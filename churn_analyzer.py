#!/usr/bin/env python3
"""
Dynamic Customer Churn Analyzer Script
Upload/Pass any Customer Churn CSV file to receive instant KPI reports and processed outputs.

Usage:
    python churn_analyzer.py --file my_data.csv
"""

import sys
import os
import argparse
import pandas as pd
import numpy as np

# Force UTF-8 output encoding for Windows command line compatibility
if sys.stdout.encoding and sys.stdout.encoding.lower() != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

def find_column(df, candidates):
    """Utility to auto-detect columns based on lists of candidates."""
    cols_lower = {col.lower().replace('_', '').replace(' ', ''): col for col in df.columns}
    for candidate in candidates:
        clean_cand = candidate.lower().replace('_', '').replace(' ', '')
        for col_lower, original_col in cols_lower.items():
            if clean_cand in col_lower:
                return original_col
    return None

def analyze_churn_csv(file_path):
    if not os.path.exists(file_path):
        print(f"Error: File '{file_path}' not found.")
        return None

    print(f"\n=======================================================")
    print(f"ANALYZING DATASET: {os.path.basename(file_path)}")
    print(f"=======================================================\n")

    try:
        df = pd.read_csv(file_path)
    except Exception as e:
        print(f"Error reading CSV file: {e}")
        return None

    total_rows = len(df)
    if total_rows == 0:
        print("Warning: CSV file is empty.")
        return None

    print(f"Loaded {total_rows} customer records with {len(df.columns)} columns.\n")

    # Column Mapping
    col_churn_flag = find_column(df, ['churnflag', 'churnstatus', 'churn', 'churned', 'cancelled', 'isactive', 'status'])
    col_cancel_date = find_column(df, ['cancellationdate', 'canceldate', 'enddate'])
    col_cancel_reason = find_column(df, ['cancellationreason', 'cancelreason', 'reason', 'churnreason', 'cause'])
    col_charges = find_column(df, ['monthlycharges', 'monthlycost', 'monthlycharge', 'charges', 'charge', 'amount', 'price', 'cost', 'fee', 'mrr'])
    col_plan = find_column(df, ['plantype', 'subscriptiontier', 'plantier', 'plan', 'tier', 'package', 'subscription', 'service', 'internetservice'])
    col_contract = find_column(df, ['contracttype', 'billingfrequency', 'contract', 'term', 'billingcycle', 'billing', 'frequency', 'paymentplan'])

    # Determine Churn Flag if not directly available
    if col_churn_flag is not None:
        df['derived_churn'] = df[col_churn_flag].apply(
            lambda x: 1 if str(x).strip().lower() in ['1', 'true', 'yes', 'churned', 'cancelled'] else 0
        )
    elif col_cancel_date is not None:
        df['derived_churn'] = np.where(
            df[col_cancel_date].notna() & (df[col_cancel_date].astype(str).str.strip() != '') & (df[col_cancel_date].astype(str).str.lower() != 'nat'),
            1, 0
        )
    elif col_cancel_reason is not None:
        df['derived_churn'] = np.where(
            df[col_cancel_reason].notna() & (df[col_cancel_reason].astype(str).str.strip() != ''),
            1, 0
        )
    else:
        print("Warning: Could not detect explicit churn flag or cancellation date column.")
        df['derived_churn'] = 0

    # Calculate Core KPIs
    churned_count = int(df['derived_churn'].sum())
    active_count = total_rows - churned_count
    churn_rate = (churned_count / total_rows) * 100
    retention_rate = 100 - churn_rate

    # ARPU & Revenue Lost
    if col_charges is not None:
        df[col_charges] = pd.to_numeric(df[col_charges].astype(str).str.replace(r'[^0-9.]', '', regex=True), errors='coerce').fillna(0)
        arpu = df[col_charges].mean()
        revenue_lost = df[df['derived_churn'] == 1][col_charges].sum()
    else:
        arpu = 0.0
        revenue_lost = 0.0

    print("-------------------------------------------------------")
    print("EXECUTIVE KPI SUMMARY")
    print("-------------------------------------------------------")
    print(f" Total Customers        : {total_rows}")
    print(f" Active Subscribers     : {active_count}")
    print(f" Churned Subscribers    : {churned_count}")
    print(f" Churn Rate             : {churn_rate:.2f}%")
    print(f" Retention Rate         : {retention_rate:.2f}%")
    if col_charges is not None:
        print(f" ARPU (Avg Monthly)     : ${arpu:.2f}")
        print(f" Monthly Revenue Lost   : ${revenue_lost:.2f}")
    print("-------------------------------------------------------\n")

    # Breakdown by Plan / Tier / Category
    if col_plan is not None:
        print(f"CHURN RATE BY {col_plan.upper()}:")
        plan_summary = df.groupby(col_plan)['derived_churn'].agg(
            Total='count',
            Churned='sum',
            ChurnRate=lambda x: (x.sum() / x.count()) * 100
        ).reset_index()
        plan_summary['ChurnRate'] = plan_summary['ChurnRate'].round(2).astype(str) + '%'
        print(plan_summary.to_string(index=False))
        print()

    # Breakdown by Contract / Frequency
    if col_contract is not None:
        print(f"CHURN RATE BY {col_contract.upper()}:")
        contract_summary = df.groupby(col_contract)['derived_churn'].agg(
            Total='count',
            Churned='sum',
            ChurnRate=lambda x: (x.sum() / x.count()) * 100
        ).reset_index()
        contract_summary['ChurnRate'] = contract_summary['ChurnRate'].round(2).astype(str) + '%'
        print(contract_summary.to_string(index=False))
        print()

    # Top Cancellation Reasons
    if col_cancel_reason is not None:
        print("TOP CANCELLATION REASONS:")
        reasons = df[df['derived_churn'] == 1][col_cancel_reason].value_counts().reset_index()
        reasons.columns = ['Reason', 'Count']
        print(reasons.to_string(index=False))
        print()

    # Save Analyzed Output CSV
    output_filename = os.path.splitext(file_path)[0] + "_analyzed.csv"
    df.to_csv(output_filename, index=False)
    print(f"Analyzed dataset exported to: {output_filename}\n")

    return df

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Analyze any customer churn CSV dataset.")
    parser.add_argument('-f', '--file', type=str, default='example1_telecom_churn.csv', help="Path to input CSV file")
    args = parser.parse_args()

    analyze_churn_csv(args.file)
