# Field Extraction Feature Guide

The Elasticsearch Mapping Module now supports extracting specific fields from your mapping without generating the full ES query. This is useful when you only need to process one field's value.

## Overview

Instead of generating a complete Elasticsearch bulk query, you can extract a single field's processed value by passing the field name as the 4th parameter to the `webform_mapping` function or via the API.

---

## Usage

### Function Signature

```javascript
webform_mapping(mapping, fields, indexName, fieldName)
```

**Parameters:**
- `mapping` - Mapping structure with `{{field}}` placeholders
- `fields` - Field data (can contain arrays)
- `indexName` - Elasticsearch index name (optional when extracting field)
- `fieldName` - **Optional**: Specific field to extract

---

## Examples

### Example 1: Extract Simple Field

**Mapping:**
```json
{
  "e_name": "{{name}}",
  "ageOfEmp": "{{age}}"
}
```

**Fields:**
```json
{
  "name": "Abhimanyu",
  "age": "30"
}
```

**Request:**
```javascript
webform_mapping(mapping, fields, indexName, "e_name")
```

**Response:**
```json
{
  "field": "e_name",
  "value": "Abhimanyu"
}
```

---

### Example 2: Extract Array Field

**Mapping:**
```json
{
  "comp": ["{{company}}"]
}
```

**Fields:**
```json
{
  "company": ["A", "B", "C"]
}
```

**Request:**
```javascript
webform_mapping(mapping, fields, indexName, "comp")
```

**Response:**
```json
{
  "field": "comp",
  "value": ["A", "B", "C"]
}
```

---

### Example 3: Extract Nested Array Field (Address)

**Mapping:**
```json
{
  "address": [
    {
      "line_1": "{{area}}",
      "city": "{{location}}"
    }
  ]
}
```

**Fields:**
```json
{
  "area": ["near this", "near that", "behind it"],
  "location": ["Jaipur", "Delhi", "Bikaner"]
}
```

**Request:**
```javascript
webform_mapping(mapping, fields, indexName, "address")
```

**Response:**
```json
{
  "field": "address",
  "value": [
    {
      "line_1": "near this",
      "city": "Jaipur"
    },
    {
      "line_1": "near that",
      "city": "Delhi"
    },
    {
      "line_1": "behind it",
      "city": "Bikaner"
    }
  ]
}
```

---

### Example 4: Extract Field with Partial Placeholders

**Mapping:**
```json
{
  "employee_id": "EMP-{{name}}-{{age}}"
}
```

**Fields:**
```json
{
  "name": "John",
  "age": "30"
}
```

**Request:**
```javascript
webform_mapping(mapping, fields, indexName, "employee_id")
```

**Response:**
```json
{
  "field": "employee_id",
  "value": "EMP-John-30"
}
```

---

## Error Handling

### Error 1: Field Does Not Exist in Mapping

**Request:**
```javascript
webform_mapping(mapping, fields, indexName, "non_existent_field")
```

**Response:**
```json
{
  "error": "Field \"non_existent_field\" does not exist in mapping"
}
```

---

### Error 2: Required Fields Missing

When the requested field requires placeholders that don't exist in the fields array:

**Mapping:**
```json
{
  "full_address": "{{area}}-{{location}}-{{city}}"
}
```

**Fields:**
```json
{
  "name": "John"
}
```

**Request:**
```javascript
webform_mapping(mapping, fields, indexName, "full_address")
```

**Response:**
```json
{
  "error": "Required fields {{area}}, {{location}}, {{city}} do not exist in fields array"
}
```

---

## API Usage

### REST API Endpoint

```bash
POST /api/map
```

**Request Body (with field extraction):**
```json
{
  "mapping": {
    "e_name": "{{name}}",
    "ageOfEmp": "{{age}}"
  },
  "fields": {
    "name": "Abhimanyu",
    "age": "30"
  },
  "fieldName": "e_name"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "field": "e_name",
    "value": "Abhimanyu"
  }
}
```

**Note:** When `fieldName` is provided, `indexName` is optional.

---

## cURL Examples

### Extract Simple Field

```bash
curl -X POST http://localhost:8080/api/map \
  -H "Content-Type: application/json" \
  -d '{
    "mapping": {"e_name": "{{name}}"},
    "fields": {"name": "Abhimanyu"},
    "fieldName": "e_name"
  }'
```

### Extract Array Field

```bash
curl -X POST http://localhost:8080/api/map \
  -H "Content-Type: application/json" \
  -d '{
    "mapping": {
      "address": [{"line_1": "{{area}}", "city": "{{location}}"}]
    },
    "fields": {
      "area": ["Street A", "Street B"],
      "location": ["City X", "City Y"]
    },
    "fieldName": "address"
  }'
```

---

## Web Interface Usage

1. Open http://localhost:8080
2. Fill in your **Mapping** and **Fields** data
3. In the **Extract Specific Field** input box, enter the field name (e.g., `e_name`, `address`, `comp`)
4. Leave the field empty to generate the full ES query
5. Click **Generate Query**

The result will show:
- **Field Name:** The extracted field name
- **Field Value:** The processed value
- **Complete Result:** Full response object

---

## Key Features

✅ **Field Validation:** Checks if the field exists in mapping
✅ **Placeholder Validation:** Validates all required placeholders are in fields array
✅ **Detailed Error Messages:** Shows which fields are missing
✅ **Supports All Field Types:** Simple, arrays, nested arrays, partial placeholders
✅ **Optional Index Name:** `indexName` not required when extracting fields

---

## Use Cases

1. **Preview Field Values:** Check how a specific field will be processed before generating the full query
2. **Debugging:** Isolate and test individual field mappings
3. **Partial Data Extraction:** Get only the data you need without processing the entire mapping
4. **Validation:** Verify required fields exist before full processing
5. **API Integration:** Extract specific fields for external systems

---

## Testing

All test cases are passing:

✅ Extract simple field → Returns field value
✅ Extract array field → Returns array
✅ Extract nested array field → Returns expanded array of objects
✅ Extract field with partial placeholders → Returns concatenated string
✅ Non-existent field → Returns error
✅ Missing required fields → Returns error with missing field names

---

## Validation Logic

The field extraction performs these validations:

1. **Field Existence Check:**
   - Verifies the requested field exists in the mapping
   - Returns error if not found

2. **Placeholder Detection:**
   - Scans the field's mapping for all `{{placeholder}}` patterns
   - Extracts unique placeholder names

3. **Field Availability Check:**
   - Validates all required placeholders exist in the fields array
   - Returns error listing all missing fields

4. **Processing:**
   - If validations pass, processes the field using the same logic as full query generation
   - Returns the processed value

---

## Comparison: Full Query vs Field Extraction

### Full Query Generation
```javascript
webform_mapping(mapping, fields, "employee_data")
```
**Returns:** Complete ES bulk insert/update query string

### Field Extraction
```javascript
webform_mapping(mapping, fields, "employee_data", "e_name")
```
**Returns:** Just the `e_name` field and its processed value

---

## Performance

Field extraction is faster than full query generation because:
- Only processes the requested field
- Skips ES query formatting
- Returns simple JSON object instead of bulk query string

---

## Tips

1. **Development:** Use field extraction during development to test individual field mappings
2. **Debugging:** When a field isn't working as expected, extract it separately to debug
3. **Validation:** Extract fields with many placeholders to ensure all required data exists
4. **Documentation:** Extract sample fields to show examples in your documentation

---

## Summary

The field extraction feature provides a powerful way to:
- Extract and preview individual field values
- Validate field mappings before full processing
- Debug specific fields in isolation
- Get detailed error messages for missing data

Access it via:
- **Web Interface:** http://localhost:8080
- **REST API:** POST `/api/map` with `fieldName` parameter
- **Direct Function Call:** `webform_mapping(mapping, fields, indexName, fieldName)`
