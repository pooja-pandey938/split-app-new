#!/bin/bash
# Run: bash setup-instance.sh
# Creates all tables, script includes, and REST API on local ServiceNow

HOST="http://localhost:8080"
AUTH="admin:admin"

sn() {
  curl -s -u "$AUTH" "$HOST$1" -H "Content-Type: application/json" -d "$2"
}

echo "=== Creating Tables ==="

# x_split_group
GID=$(sn "/api/now/table/sys_db_object" '{"name":"x_split_group","label":"Group"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('result',{}).get('sys_id',''))")
echo "x_split_group: $GID"
sn "/api/now/table/sys_dictionary" "{\"table\":\"x_split_group\",\"name\":\"name\",\"type\":\"string\",\"max_length\":\"100\",\"mandatory\":true}" > /dev/null
sn "/api/now/table/sys_dictionary" "{\"table\":\"x_split_group\",\"name\":\"description\",\"type\":\"string\",\"max_length\":\"4000\",\"mandatory\":false}" > /dev/null

# x_split_expense
EID=$(sn "/api/now/table/sys_db_object" '{"name":"x_split_expense","label":"Expense"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('result',{}).get('sys_id',''))")
echo "x_split_expense: $EID"
sn "/api/now/table/sys_dictionary" '{"table":"x_split_expense","name":"description","type":"string","max_length":"200","mandatory":true}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_expense","name":"amount","type":"decimal","max_length":"20","mandatory":true}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_expense","name":"date","type":"date","mandatory":true}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_expense","name":"category","type":"string","max_length":"50","mandatory":false}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_expense","name":"split_type","type":"string","max_length":"20","mandatory":true}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_expense","name":"payer","type":"reference","reference":"sys_user","mandatory":true}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_expense","name":"group","type":"reference","reference":"x_split_group","mandatory":true}' > /dev/null

# x_split_settlement
SID=$(sn "/api/now/table/sys_db_object" '{"name":"x_split_settlement","label":"Settlement"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('result',{}).get('sys_id',''))")
echo "x_split_settlement: $SID"
sn "/api/now/table/sys_dictionary" '{"table":"x_split_settlement","name":"from_user","type":"reference","reference":"sys_user","mandatory":true}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_settlement","name":"to_user","type":"reference","reference":"sys_user","mandatory":true}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_settlement","name":"amount","type":"decimal","max_length":"20","mandatory":true}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_settlement","name":"group","type":"reference","reference":"x_split_group","mandatory":true}' > /dev/null

# x_split_group_member
MID=$(sn "/api/now/table/sys_db_object" '{"name":"x_split_group_member","label":"Group Member"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('result',{}).get('sys_id',''))")
echo "x_split_group_member: $MID"
sn "/api/now/table/sys_dictionary" '{"table":"x_split_group_member","name":"group","type":"reference","reference":"x_split_group","mandatory":true}' > /dev/null
sn "/api/now/table/sys_dictionary" '{"table":"x_split_group_member","name":"user","type":"reference","reference":"sys_user","mandatory":true}' > /dev/null

echo "=== Tables Created ==="

# Create Script Includes
echo "=== Creating Script Includes ==="

SCRIPT1=$(cat sn-backend/sys_script_include/SplitGroupAPI.xml | python3 -c "
import sys
content = open('/dev/stdin').read()
# Extract CDATA content
start = content.index('<script><![CDATA[') + len('<script><![CDATA[')
end = content.index(']]></script>')
print(content[start:end])
" 2>/dev/null || cat sn-backend/sys_script_include/SplitGroupAPI.xml | grep -o '<script><!\[CDATA\[.*\]\]></script>' | sed 's/<script><!\[CDATA\[//;s/\]\]><\/script>//')

SCRIPT2=$(cat sn-backend/sys_script_include/SplitGroupUtils.xml | python3 -c "
import sys
content = open('/dev/stdin').read()
start = content.index('<script><![CDATA[') + len('<script><![CDATA[')
end = content.index(']]></script>')
print(content[start:end])
" 2>/dev/null || cat sn-backend/sys_script_include/SplitGroupUtils.xml | grep -o '<script><!\[CDATA\[.*\]\]></script>' | sed 's/<script><!\[CDATA\[//;s/\]\]><\/script>//')

# Actually let's just use the raw file content approach
python3 -c "
import json, re

def extract_script(filepath):
    with open(filepath) as f:
        content = f.read()
    match = re.search(r'<script><!\[CDATA\[(.*?)\]\]></script>', content, re.DOTALL)
    if match:
        return match.group(1).strip()
    return ''

api_script = extract_script('sn-backend/sys_script_include/SplitGroupAPI.xml')
utils_script = extract_script('sn-backend/sys_script_include/SplitGroupUtils.xml')

import subprocess

# Create SplitGroupAPI
r = subprocess.run(['curl', '-s', '-u', '$AUTH', '$HOST/api/now/table/sys_script_include',
  '-H', 'Content-Type: application/json',
  '-d', json.dumps({'name': 'SplitGroupAPI', 'access': 'public', 'script': api_script})],
  capture_output=True, text=True)
result = json.loads(r.stdout)
print('SplitGroupAPI:', result.get('result',{}).get('sys_id','FAILED'))

# Create SplitGroupUtils
r = subprocess.run(['curl', '-s', '-u', '$AUTH', '$HOST/api/now/table/sys_script_include',
  '-H', 'Content-Type: application/json',
  '-d', json.dumps({'name': 'SplitGroupUtils', 'access': 'public', 'script': utils_script})],
  capture_output=True, text=True)
result = json.loads(r.stdout)
print('SplitGroupUtils:', result.get('result',{}).get('sys_id','FAILED'))
"

echo "=== Creating REST API ==="

# Create REST API definition
sn "/api/now/table/sys_ws_definition" '{"name":"x_split","api_version":"1.0","base_path":"/api/x_split/x_split","description":"Split App API","requires_authentication":true}'
echo "REST API definition created"

echo "=== Setup Complete ==="
