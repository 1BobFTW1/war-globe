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
input_file = 'MasterList.csv'
output_file = 'MasterList.json'

# Get the current directory
current_dir = os.path.dirname(os.path.abspath(__file__))
input_path = os.path.join(current_dir, input_file)
output_path = os.path.join(current_dir, output_file)

print(f"Converting {input_path} to {output_path}")

# Check if input file exists
if not os.path.exists(input_path):
    print(f"Error: Input file {input_path} does not exist")
    sys.exit(1)

# Read the CSV file
try:
    print(f"Reading CSV file: {input_path}")
    df = pd.read_csv(input_path)
    
    print(f"CSV file read successfully with {len(df)} rows")
    
    # Replace NaN values with empty strings for proper JSON serialization
    result = json.loads(df.fillna("").to_json(orient='records'))
    
    print(f"Converting data to JSON")
    # Write the JSON data to a file
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    
    print(f"Successfully converted CSV to JSON. Output saved to {output_path}")
    
except Exception as e:
    print(f"Error converting CSV to JSON: {str(e)}")
    print("Traceback:")
    traceback.print_exc()
