# Elasticsearch Mapping Module - Developer Guide

## Table of Contents
- [Overview](#overview)
- [What Problem Does It Solve?](#what-problem-does-it-solve)
- [Key Concepts](#key-concepts)
- [Core Features](#core-features)
- [How It Works](#how-it-works)
- [Usage Examples](#usage-examples)
- [API Reference](#api-reference)
- [Common Use Cases](#common-use-cases)
- [Best Practices](#best-practices)
- [Limitations](#limitations)
- [Integration Guide](#integration-guide)

---

## Overview

The Elasticsearch Mapping Module is a data transformation tool that bridges the gap between your application's data structure and Elasticsearch index requirements. It allows you to define a mapping template once and automatically transform your data to match your ES index structure, regardless of how your source data is organized.

### What It Does
- Maps dynamic field names to Elasticsearch index field names
- Handles complex nested structures and arrays automatically
- Generates ready-to-use Elasticsearch bulk API queries
- Validates data before transformation
- Supports both insert and update operations

### What It Doesn't Do
- Does NOT connect to Elasticsearch (query generation only)
- Does NOT validate Elasticsearch index schemas
- Does NOT execute queries (you control when/how to send to ES)

---

## What Problem Does It Solve?

### Problem Scenario
You have an application where:
- Users submit data through web forms with custom field names
- Each form can have different field structures
- You need to store this data in Elasticsearch with standardized field names
- The data might have arrays that need to be expanded into nested objects
- You have multiple ES indices with different mapping requirements

### Traditional Approach
```javascript
// Manual transformation for each form
if (formData.user_name) {
  esData.employee_name = formData.user_name;
}
if (formData.age) {
  esData.employee_age = formData.age;
}
// ... hundreds of lines of mapping code
// ... repeated for each different form/index
```

### With This Module
```javascript
// Define mapping once
const mapping = {
  "employee_name": "{{user_name}}",
  "employee_age": "{{age}}"
};

// Transform any data automatically
const query = webform_mapping(mapping, formData, "employees_index");
// Ready to send to Elasticsearch!
```

---

## Key Concepts

### 1. Mapping Template
A JSON structure that defines your Elasticsearch index fields with placeholders for dynamic data.

**Example:**
```json
{
  "employee_name": "{{name}}",
  "employee_id": "EMP-{{id}}",
  "departments": ["{{dept}}"]
}
```

### 2. Field Data
Your actual application data with any field names.

**Example:**
```json
{
  "name": "John Doe",
  "id": "12345",
  "dept": ["Sales", "Marketing"]
}
```

### 3. Placeholder Syntax
Use `{{field_name}}` to reference fields from your data.

**Types:**
- **Simple:** `"{{name}}"` - Direct replacement
- **Prefix:** `"EMP-{{name}}"` - Add prefix to value
- **Suffix:** `"{{name}}-ACTIVE"` - Add suffix to value
- **Multiple:** `"{{first}}-{{last}}"` - Combine multiple fields

### 4. Output
Elasticsearch bulk API query string ready to be sent to your ES cluster.

---

## Core Features

### 1. ✅ Flexible Placeholder Mapping
Map any source field to any target field with dynamic placeholders.

### 2. ✅ Automatic Array Expansion
Arrays are automatically expanded into proper Elasticsearch nested structures.

**Input:**
```json
{
  "address": [{"street": "{{streets}}", "city": "{{cities}}"}],
  "streets": ["Street A", "Street B"],
  "cities": ["City X", "City Y"]
}
```

**Output:**
```json
{
  "address": [
    {"street": "Street A", "city": "City X"},
    {"street": "Street B", "city": "City Y"}
  ]
}
```

### 3. ✅ Partial Placeholders
Combine static text with dynamic values.

```json
"employee_id": "EMP-{{name}}-{{year}}"
// Result: "EMP-John-2025"
```

### 4. ✅ Field Extraction
Extract and validate individual fields without generating full queries.

### 5. ✅ Insert & Update Operations
Generate both insert and update queries with upsert support.

### 6. ✅ Validation
- Checks if requested fields exist in mapping
- Validates required placeholders are available
- Provides detailed error messages

---

## How It Works

### Process Flow

```
┌─────────────────┐
│   Your Data     │
│  (Any Format)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Your Mapping   │
│   Template      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    Module       │
│  Processes &    │
│   Validates     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  ES Bulk Query  │
│ (Ready to Send) │
└─────────────────┘
```

### Transformation Steps

1. **Parse Mapping:** Identifies all placeholders in your mapping
2. **Validate Data:** Checks if all required fields are present
3. **Process Simple Fields:** Replaces placeholders with values
4. **Expand Arrays:** Creates multiple objects from array data
5. **Handle Nested Structures:** Recursively processes nested objects
6. **Generate Query:** Creates ES bulk API format

---

## Usage Examples

### Example 1: Basic Employee Data

**Scenario:** Transform user form data to ES employee index

**Your Data:**
```json
{
  "full_name": "Jane Smith",
  "years": "28",
  "gender": "Female"
}
```

**Your ES Index Needs:**
```json
{
  "employee_name": "...",
  "age": "...",
  "gender_code": "..."
}
```

**Mapping:**
```json
{
  "employee_name": "{{full_name}}",
  "age": "{{years}}",
  "gender_code": "{{gender}}"
}
```

**Result:**
```json
{
  "employee_name": "Jane Smith",
  "age": "28",
  "gender_code": "Female"
}
```

---

### Example 2: E-commerce Product with Categories

**Your Data:**
```json
{
  "product_name": "Laptop",
  "price_usd": "999",
  "categories": ["Electronics", "Computers", "Hardware"],
  "tags": ["popular", "sale", "featured"]
}
```

**Mapping:**
```json
{
  "name": "{{product_name}}",
  "price": "{{price_usd}}",
  "product_categories": ["{{categories}}"],
  "product_tags": ["{{tags}}"]
}
```

**Result:**
```json
{
  "name": "Laptop",
  "price": "999",
  "product_categories": ["Electronics", "Computers", "Hardware"],
  "product_tags": ["popular", "sale", "featured"]
}
```

---

### Example 3: Multi-Location Business

**Your Data:**
```json
{
  "business_name": "TechCorp",
  "locations": ["New York", "London", "Tokyo"],
  "contact_emails": ["ny@tech.com", "ld@tech.com", "tk@tech.com"],
  "phone_numbers": ["+1-555-0001", "+44-555-0002", "+81-555-0003"]
}
```

**Mapping:**
```json
{
  "company_name": "{{business_name}}",
  "offices": [
    {
      "city": "{{locations}}",
      "email": "{{contact_emails}}",
      "phone": "{{phone_numbers}}"
    }
  ]
}
```

**Result:**
```json
{
  "company_name": "TechCorp",
  "offices": [
    {
      "city": "New York",
      "email": "ny@tech.com",
      "phone": "+1-555-0001"
    },
    {
      "city": "London",
      "email": "ld@tech.com",
      "phone": "+44-555-0002"
    },
    {
      "city": "Tokyo",
      "email": "tk@tech.com",
      "phone": "+81-555-0003"
    }
  ]
}
```

---

### Example 4: ID Generation with Prefixes

**Your Data:**
```json
{
  "user": "john_doe",
  "timestamp": "20250127",
  "dept_code": "SALES"
}
```

**Mapping:**
```json
{
  "user_id": "USR-{{user}}-{{timestamp}}",
  "department": "DEPT-{{dept_code}}",
  "reference": "REF-{{timestamp}}-{{dept_code}}"
}
```

**Result:**
```json
{
  "user_id": "USR-john_doe-20250127",
  "department": "DEPT-SALES",
  "reference": "REF-20250127-SALES"
}
```

---

### Example 5: Field Extraction

**Use Case:** Extract only the "offices" field to preview before full insert

**Request:**
```javascript
webform_mapping(mapping, data, indexName, "offices")
```

**Result:**
```json
{
  "field": "offices",
  "value": [
    {"city": "New York", "email": "ny@tech.com"},
    {"city": "London", "email": "ld@tech.com"}
  ]
}
```

---

## API Reference

### Function: `webform_mapping()`

**Purpose:** Transform data according to mapping template

**Signature:**
```javascript
webform_mapping(mapping, fields, indexName, fieldName)
```

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `mapping` | Object | Yes | Mapping template with placeholders |
| `fields` | Object | Yes | Your source data |
| `indexName` | String | Yes* | Elasticsearch index name |
| `fieldName` | String | No | Specific field to extract (optional) |

*Required only when not using field extraction

**Returns:**

**Without `fieldName` (Full Query):**
```
ES Bulk API query string (newline-delimited JSON)
```

**With `fieldName` (Field Extraction):**
```json
{
  "field": "field_name",
  "value": <processed_value>
}
```

**Or Error:**
```json
{
  "error": "Error message"
}
```

---

### REST API: `POST /api/map`

**Endpoint:** `http://your-server:8080/api/map`

**Request Body:**
```json
{
  "mapping": { /* mapping template */ },
  "fields": { /* your data */ },
  "indexName": "your_index",
  "operationType": "insert",  // or "update"
  "docId": "doc_id",          // required for update
  "fieldName": "field_name"   // optional, for field extraction
}
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "action": { /* ES action object */ },
    "document": { /* transformed document */ },
    "bulkQuery": "ES bulk query string",
    "formatted": {
      "action": "formatted JSON",
      "document": "formatted JSON"
    }
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Error description"
}
```

---

## Common Use Cases

### 1. **Dynamic Web Forms**
- Users create custom forms with any field names
- Store standardized data in Elasticsearch
- Support multiple form versions without code changes

### 2. **Multi-Tenant Applications**
- Each tenant has different data structures
- Single ES index with consistent schema
- Map tenant-specific fields to standard fields

### 3. **Data Integration**
- Import data from multiple sources (CSV, API, databases)
- Each source has different column/field names
- Standardize all data before ES insertion

### 4. **Migration Projects**
- Migrating from old system to new ES structure
- Field names changed between versions
- Map old field names to new schema

### 5. **API Aggregation**
- Collecting data from multiple third-party APIs
- Each API returns different JSON structures
- Normalize into single ES index format

### 6. **Multi-Language Applications**
- Same data collected in different languages
- Field names vary by locale
- Map to single standardized ES index

---

## Best Practices

### 1. **Design Reusable Mappings**
Store mapping templates in configuration files or database, not hardcoded.

```javascript
// ✅ Good
const mapping = await loadMappingTemplate('employee_index');
const query = webform_mapping(mapping, data, 'employees');

// ❌ Avoid
const query = webform_mapping({hardcoded: "{{data}}"}, data, 'employees');
```

### 2. **Validate Before Transform**
Use field extraction to validate before generating full query.

```javascript
// Check if required field exists
const validation = webform_mapping(mapping, data, index, 'critical_field');
if (validation.error) {
  // Handle missing data
  return;
}

// Proceed with full transformation
const query = webform_mapping(mapping, data, index);
```

### 3. **Handle Array Lengths**
Ensure all arrays in nested structures have the same length.

```javascript
// ✅ Good - Same length
{
  "streets": ["Street A", "Street B"],
  "cities": ["City X", "City Y"]
}

// ⚠️ Problematic - Different lengths
{
  "streets": ["Street A", "Street B", "Street C"],
  "cities": ["City X", "City Y"]  // Missing one city
}
```

### 4. **Use Meaningful Field Names**
Choose clear, descriptive placeholder names.

```javascript
// ✅ Good
"employee_email": "{{email_address}}"

// ❌ Confusing
"employee_email": "{{e}}"
```

### 5. **Test Mappings Incrementally**
Test complex mappings field by field using extraction.

```javascript
// Test each field separately
const field1 = webform_mapping(mapping, data, index, 'simple_field');
const field2 = webform_mapping(mapping, data, index, 'complex_field');
const field3 = webform_mapping(mapping, data, index, 'nested_field');

// Once all fields work, generate full query
const fullQuery = webform_mapping(mapping, data, index);
```

### 6. **Document Your Mappings**
Add comments explaining complex mappings.

```json
{
  "mappings": {
    "employee_index": {
      "description": "Main employee data index",
      "fields": {
        "emp_id": {
          "template": "EMP-{{id}}-{{year}}",
          "note": "Format: EMP-{employee_id}-{current_year}"
        }
      }
    }
  }
}
```

### 7. **Handle Missing Data Gracefully**
Always check for errors in the response.

```javascript
const result = webform_mapping(mapping, data, index, fieldName);

if (result.error) {
  console.error('Mapping error:', result.error);
  // Log missing fields, notify user, etc.
  return;
}

// Proceed with result
```

---

## Limitations

### 1. **Array Length Synchronization**
When using multiple arrays in a nested structure, they must have the same length. The module uses index-based pairing.

**Example:**
```javascript
// These will be paired by index:
// streets[0] with cities[0]
// streets[1] with cities[1]
{
  "streets": ["Street A", "Street B"],
  "cities": ["City X", "City Y"]
}
```

### 2. **No Elasticsearch Connection**
This module only generates queries. You need to send them to ES yourself.

```javascript
// Module generates query
const bulkQuery = webform_mapping(mapping, data, index);

// You send to ES
await esClient.bulk({ body: bulkQuery });
```

### 3. **No Schema Validation**
The module doesn't validate against your actual ES index mappings. Ensure your mapping template matches your ES schema.

### 4. **Placeholder Name Restrictions**
- Cannot contain `{` or `}` characters
- Case-sensitive
- Must exist in fields data

### 5. **Performance Considerations**
- Large arrays (1000+ elements) may take longer to process
- Deep nesting (10+ levels) increases processing time
- Consider batch processing for bulk operations

### 6. **Type Preservation**
String placeholders return strings. For number types, parse after transformation:

```javascript
const result = JSON.parse(bulkQuery.split('\n')[1]);
result.age = parseInt(result.age);
```

---

## Integration Guide

### Step 1: Setup

**Using Docker:**
```bash
docker-compose up -d
```

**Without Docker:**
```bash
npm install
npm start
```

### Step 2: Create Mapping Template

Define your mapping based on your ES index structure:

```json
{
  "es_field_1": "{{your_data_field_1}}",
  "es_field_2": "{{your_data_field_2}}",
  "es_nested_field": [
    {
      "nested_prop_1": "{{your_array_field_1}}",
      "nested_prop_2": "{{your_array_field_2}}"
    }
  ]
}
```

### Step 3: Prepare Your Data

Collect data from your application:

```javascript
const userData = {
  your_data_field_1: "value1",
  your_data_field_2: "value2",
  your_array_field_1: ["a", "b", "c"],
  your_array_field_2: ["x", "y", "z"]
};
```

### Step 4: Generate Query

**Option A: REST API**
```javascript
const response = await fetch('http://localhost:8080/api/map', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    mapping: mappingTemplate,
    fields: userData,
    indexName: 'your_index'
  })
});

const { data } = await response.json();
const bulkQuery = data.bulkQuery;
```

**Option B: Direct Function Call**
```javascript
const mappingModule = require('./src/mappingModule');
const bulkQuery = mappingModule.webform_mapping(
  mappingTemplate,
  userData,
  'your_index'
);
```

### Step 5: Send to Elasticsearch

```javascript
const { Client } = require('@elastic/elasticsearch');
const client = new Client({ node: 'http://localhost:9200' });

// Send bulk query
await client.bulk({
  body: bulkQuery,
  refresh: true
});
```

### Step 6: Verify

```javascript
// Search to verify
const result = await client.search({
  index: 'your_index',
  body: {
    query: { match_all: {} }
  }
});

console.log(result.hits.hits);
```

---

## Error Handling

### Common Errors and Solutions

#### 1. "Field does not exist in mapping"
**Cause:** Requested field name not in mapping template

**Solution:** Check field name spelling, verify mapping structure

```javascript
// ❌ Wrong field name
webform_mapping(mapping, data, index, 'emplyee_name');

// ✅ Correct field name
webform_mapping(mapping, data, index, 'employee_name');
```

#### 2. "Required fields do not exist in fields array"
**Cause:** Placeholder references field not in your data

**Solution:** Add missing fields to your data or update mapping

```javascript
// Mapping requires 'email' but data doesn't have it
const mapping = { "emp_email": "{{email}}" };
const data = { "name": "John" };  // Missing 'email'

// Fix: Add missing field
const data = { "name": "John", "email": "john@example.com" };
```

#### 3. "Invalid JSON format"
**Cause:** Malformed JSON in mapping or fields

**Solution:** Validate JSON syntax

```javascript
// Use JSON validator
try {
  JSON.parse(mappingString);
  JSON.parse(fieldsString);
} catch (e) {
  console.error('Invalid JSON:', e.message);
}
```

---

## Performance Tips

### 1. **Batch Processing**
Process multiple records in batches:

```javascript
const batchSize = 100;
for (let i = 0; i < records.length; i += batchSize) {
  const batch = records.slice(i, i + batchSize);
  const queries = batch.map(record =>
    webform_mapping(mapping, record, index)
  );
  // Send batch to ES
}
```

### 2. **Cache Mapping Templates**
Load mapping templates once and reuse:

```javascript
const mappingCache = new Map();

function getCachedMapping(indexName) {
  if (!mappingCache.has(indexName)) {
    mappingCache.set(indexName, loadMapping(indexName));
  }
  return mappingCache.get(indexName);
}
```

### 3. **Parallel Processing**
Process independent records in parallel:

```javascript
const promises = records.map(record =>
  processRecord(mapping, record, index)
);
await Promise.all(promises);
```

---

## Testing Your Integration

### Test Checklist

- [ ] Simple field mapping works
- [ ] Array fields are preserved
- [ ] Nested arrays expand correctly
- [ ] Partial placeholders combine properly
- [ ] Field extraction returns correct values
- [ ] Error handling works for missing fields
- [ ] Error handling works for missing placeholders
- [ ] Insert query format is correct
- [ ] Update query format is correct
- [ ] Bulk operations complete successfully

### Sample Test

```javascript
// Test 1: Basic transformation
const mapping = { "name": "{{full_name}}" };
const data = { "full_name": "John Doe" };
const result = webform_mapping(mapping, data, "test_index");

console.assert(
  result.includes('"name":"John Doe"'),
  'Basic mapping failed'
);

// Test 2: Field extraction
const extracted = webform_mapping(mapping, data, "test_index", "name");
console.assert(
  extracted.field === "name" && extracted.value === "John Doe",
  'Field extraction failed'
);
```

---

## Support and Resources

### Documentation Files
- `README.md` - Quick start and installation
- `DEVELOPER_GUIDE.md` - This document
- `FIELD_EXTRACTION_GUIDE.md` - Field extraction details
- `PARTIAL_PLACEHOLDERS_EXAMPLES.md` - Placeholder examples
- `QUICK_START.md` - Quick reference

### Web Interface
- **URL:** http://localhost:8080
- **Features:** Interactive testing, example data, live preview

### API Health Check
```bash
curl http://localhost:8080/health
```

### Example Data
```bash
curl http://localhost:8080/api/example
```

---

## Summary

The Elasticsearch Mapping Module simplifies data transformation by:

✅ **Separating concerns** - Mapping logic separate from business logic
✅ **Reducing code** - One mapping template replaces hundreds of lines
✅ **Increasing flexibility** - Change mappings without code changes
✅ **Improving maintainability** - Centralized mapping configuration
✅ **Enabling validation** - Check data before processing
✅ **Supporting complexity** - Handles nested arrays automatically

### When to Use This Module

✅ **Use when:**
- You have dynamic data structures
- Multiple data sources with different formats
- Need to standardize data before ES insertion
- Want to separate mapping logic from application code
- Have complex nested array requirements

❌ **Don't use when:**
- Data already matches ES structure exactly
- Simple one-to-one field mapping (overkill)
- Need real-time streaming (use ES ingest pipelines)
- Require ES schema validation (use ES index settings)

---

## Next Steps

1. **Start Simple:** Test with basic mappings using the web interface
2. **Add Complexity:** Try nested arrays and partial placeholders
3. **Integrate:** Connect to your application's data source
4. **Scale:** Implement batch processing for production use
5. **Monitor:** Track transformation errors and performance

---

**Version:** 1.0.0
**Last Updated:** January 2025
**Access:** http://localhost:8080
