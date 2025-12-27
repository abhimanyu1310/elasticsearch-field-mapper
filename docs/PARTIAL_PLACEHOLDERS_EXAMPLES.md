# Partial Placeholder Examples

The module now supports various partial placeholder patterns:

## Supported Patterns

### 1. **Simple Placeholder**
```json
"field": "{{name}}"
```
**Result:** Direct field value replacement

---

### 2. **Placeholder with Prefix**
```json
"field": "prefix-{{name}}"
```
**Example:**
- Input: `name = "John"`
- Output: `"prefix-John"`

---

### 3. **Placeholder with Suffix**
```json
"field": "{{name}}-suffix"
```
**Example:**
- Input: `name = "John"`
- Output: `"John-suffix"`

---

### 4. **Multiple Placeholders**
```json
"field": "{{area}}-{{location}}"
```
**Example:**
- Input: `area = "Street A"`, `location = "Jaipur"`
- Output: `"Street A-Jaipur"`

---

### 5. **Multiple Placeholders with Mixed Text**
```json
"field": "prefix-{{field1}}-middle-{{field2}}-suffix"
```
**Example:**
- Input: `field1 = "A"`, `field2 = "B"`
- Output: `"prefix-A-middle-B-suffix"`

---

### 6. **Array Fields in Non-Array Context**
When you use array fields in a non-array context, they are joined with commas:

```json
"field": "{{area}}-{{location}}"
```
**Example:**
- Input: `area = ["Street A", "Street B"]`, `location = ["Jaipur", "Delhi"]`
- Output: `"Street A, Street B-Jaipur, Delhi"`

---

### 7. **Array Expansion with Partial Placeholders**
When placeholders are inside an array template, each element gets expanded:

```json
{
  "addresses": [
    {
      "line_1": "{{area}}-suffix",
      "line_2": "prefix-{{location}}",
      "full": "{{area}}-{{location}}-{{company}}"
    }
  ]
}
```

**Input:**
```json
{
  "area": ["Street A", "Street B", "Street C"],
  "location": ["Jaipur", "Delhi", "Mumbai"],
  "company": ["TechCorp", "DataInc", "CloudSys"]
}
```

**Output:**
```json
{
  "addresses": [
    {
      "line_1": "Street A-suffix",
      "line_2": "prefix-Jaipur",
      "full": "Street A-Jaipur-TechCorp"
    },
    {
      "line_1": "Street B-suffix",
      "line_2": "prefix-Delhi",
      "full": "Street B-Delhi-DataInc"
    },
    {
      "line_1": "Street C-suffix",
      "line_2": "prefix-Mumbai",
      "full": "Street C-Mumbai-CloudSys"
    }
  ]
}
```

---

## Complete Working Example

**Input Mapping:**
```json
{
  "employee_id": "EMP-{{name}}",
  "full_address": "{{area}}-{{location}}",
  "email": "{{name}}@company.com",
  "department_code": "DEPT-{{gender}}-{{age}}",
  "address_details": [
    {
      "line_1": "{{area}}-suffix",
      "line_2": "prefix-{{location}}",
      "full_line": "{{area}}-{{location}}-{{company}}"
    }
  ]
}
```

**Input Fields:**
```json
{
  "name": "John",
  "age": "30",
  "gender": "M",
  "company": ["TechCorp", "DataInc", "CloudSys"],
  "area": ["Street A", "Street B", "Street C"],
  "location": ["Jaipur", "Delhi", "Mumbai"]
}
```

**Output:**
```json
{
  "employee_id": "EMP-John",
  "full_address": "Street A, Street B, Street C-Jaipur, Delhi, Mumbai",
  "email": "John@company.com",
  "department_code": "DEPT-M-30",
  "address_details": [
    {
      "line_1": "Street A-suffix",
      "line_2": "prefix-Jaipur",
      "full_line": "Street A-Jaipur-TechCorp"
    },
    {
      "line_1": "Street B-suffix",
      "line_2": "prefix-Delhi",
      "full_line": "Street B-Delhi-DataInc"
    },
    {
      "line_1": "Street C-suffix",
      "line_2": "prefix-Mumbai",
      "full_line": "Street C-Mumbai-CloudSys"
    }
  ]
}
```

---

## How It Works

1. **Exact Placeholder Match**: If the entire value is just `{{field}}`, it returns the field value as-is (preserving type)

2. **Partial Placeholders**: If the value contains placeholders along with other text:
   - All placeholders are found using regex `/{{(.+?)}}/g`
   - Each placeholder is replaced with its corresponding field value
   - If a field value is an array, it's joined with `", "` (comma-space)

3. **Array Context**: When placeholders are inside an array template:
   - The module detects which fields are arrays
   - Expands the template to match the array length
   - Each element uses the corresponding array index

---

## Testing

You can test all these patterns at: **http://localhost:8080**

Or use the API:
```bash
curl -X POST http://localhost:8080/api/map \
  -H "Content-Type: application/json" \
  -d @test_partial_placeholders.json
```
