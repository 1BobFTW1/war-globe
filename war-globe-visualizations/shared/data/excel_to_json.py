#!/usr/bin/env python3
import pandas as pd
import json
import os
import sys
import traceback

# Print Python version and working directory for debugging
print(f"Python version: {sys.version}")
print(f"Current working directory: {os.getcwd()}")

# Define the input and output file paths
input_file = 'New-MasterList.xlsx'
output_file = 'New-MasterList.json'

# Get the current directory
current_dir = os.path.dirname(os.path.abspath(__file__))
input_path = os.path.join(current_dir, input_file)
output_path = os.path.join(current_dir, output_file)

print(f"Converting {input_path} to {output_path}")

# Check if input file exists
if not os.path.exists(input_path):
    print(f"Error: Input file {input_path} does not exist")
    sys.exit(1)

# Read the Excel file
try:
    print(f"Reading Excel file: {input_path}")
    # Try to read all sheets
    excel_data = pd.read_excel(input_path, sheet_name=None)
    
    print(f"Excel file read successfully")
    # Check if there are multiple sheets
    if len(excel_data) > 1:
        print(f"Found {len(excel_data)} sheets: {list(excel_data.keys())}")
        
        # Convert each sheet to a dictionary
        result = {}
        for sheet_name, df in excel_data.items():
            print(f"Processing sheet: {sheet_name} with {len(df)} rows")
            # Replace NaN values with empty strings for proper JSON serialization
            result[sheet_name] = json.loads(df.fillna("").to_json(orient='records'))
    else:
        # If there's only one sheet, just use that data
        sheet_name = list(excel_data.keys())[0]
        df = excel_data[sheet_name]
        print(f"Found single sheet: {sheet_name} with {len(df)} rows")
        result = json.loads(df.fillna("").to_json(orient='records'))
    
    print(f"Converting data to JSON")
    # Write the JSON data to a file
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    
    print(f"Successfully converted Excel to JSON. Output saved to {output_path}")
    
except Exception as e:
    print(f"Error converting Excel to JSON: {str(e)}")
    print("Traceback:")
    traceback.print_exc()
