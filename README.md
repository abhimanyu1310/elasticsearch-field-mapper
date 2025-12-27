# Elasticsearch Mapping Module

A Node.js module that maps data fields to Elasticsearch index structures with placeholder replacement. This tool helps you transform your data into Elasticsearch bulk insert/update queries without actually connecting to Elasticsearch.

## Features

- **Flexible Field Mapping**: Map any data structure to Elasticsearch index format
- **Placeholder Syntax**: Use `{{field_name}}` placeholders in your mapping
- **Array Support**: Automatically expands arrays and nested structures
- **Nested Objects**: Handles complex nested Elasticsearch structures
- **Web Interface**: Beautiful HTML GUI for testing and visualization
- **REST API**: Programmatic access via HTTP endpoints
- **Docker Support**: Easy deployment with Docker and Docker Compose

## Quick Start

### Using Docker (Recommended)

1. **Build and start the container:**
   ```bash
   docker-compose up --build
   ```

2. **Access the application:**
   Open your browser and navigate to: `http://localhost:8080`

3. **Stop the container:**
   ```bash
   docker-compose down
   ```

### Without Docker

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Access the application:**
   Open your browser and navigate to: `http://localhost:8080`

## Usage Example

### Mapping Configuration

Define your Elasticsearch index structure with placeholders:

```json
{
  "e_name": "{{name}}",
  "ageOfEmp": "{{age}}",
  "gen": "{{gender}}",
  "comp": [
    "{{company}}"
  ],
  "address": [
    {
      "line_1": "{{area}}",
      "city": "{{location}}"
    }
  ]
}
```

### Field Data

Provide your actual data:

```json
{
  "name": "Abhimanyu",
  "age": "30",
  "gender": "male",
  "company": ["A", "B", "C"],
  "area": ["near this", "near that", "behind it"],
  "location": ["Jaipur", "Delhi", "Bikaner"]
}
```

### Output

The module will generate:

```json
{
  "e_name": "Abhimanyu",
  "ageOfEmp": "30",
  "gen": "male",
  "comp": ["A", "B", "C"],
  "address": [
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

## API Reference

### POST /api/map

Process mapping and generate Elasticsearch query.

**Request Body:**
```json
{
  "mapping": {
    "field1": "{{data_field1}}",
    "field2": "{{data_field2}}"
  },
  "fields": {
    "data_field1": "value1",
    "data_field2": "value2"
  },
  "indexName": "my_index",
  "operationType": "insert",
  "docId": "optional_doc_id"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "action": {
      "index": {
        "_index": "my_index"
      }
    },
    "document": {
      "field1": "value1",
      "field2": "value2"
    },
    "bulkQuery": "...",
    "formatted": {
      "action": "...",
      "document": "..."
    }
  }
}
```

### GET /api/example

Get example mapping and field data.

### GET /docs/:filename

Serve markdown documentation files. Replace `:filename` with any of these files:
- DEVELOPER_GUIDE.md
- MODULE_OVERVIEW.md
- FIELD_EXTRACTION_GUIDE.md
- PARTIAL_PLACEHOLDERS_EXAMPLES.md
- QUICK_START.md
- README.md
- UI_DESIGN_IMPROVEMENTS.md

**Example**: `http://localhost:8080/docs/DEVELOPER_GUIDE.md`

### GET /health

Health check endpoint.

**Response:**
```json
{"status": "ok", "timestamp": "2025-12-27T10:57:42.418Z"}
```

## Array Expansion Logic

When a field is an array and it's mapped to a structure that's also an array, the module automatically expands it:

**Input:**
- `area`: `["near this", "near that", "behind it"]`
- `location`: `["Jaipur", "Delhi", "Bikaner"]`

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

**Output:**
```json
{
  "address": [
    { "line_1": "near this", "city": "Jaipur" },
    { "line_1": "near that", "city": "Delhi" },
    { "line_1": "behind it", "city": "Bikaner" }
  ]
}
```

## Project Structure

```
.
├── src/
│   ├── index.js           # Express server
│   └── mappingModule.js   # Core mapping logic
├── public/
│   └── index.html         # Web interface
├── package.json           # Dependencies
├── Dockerfile             # Docker image configuration
├── docker-compose.yml     # Docker Compose configuration
└── README.md              # This file
```

## Docker Commands

### Build the image:
```bash
docker build -t es-mapping-module .
```

### Run the container:
```bash
docker run -p 8080:3000 es-mapping-module
```

### Using Docker Compose:
```bash
# Start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down

# Rebuild and start
docker-compose up --build
```

## Environment Variables

- `PORT`: Internal server port (default: 3000, mapped to 8080 in Docker)
- `NODE_ENV`: Environment mode (default: production)

## Development

### Install development dependencies:
```bash
npm install
```

### Run in development mode with auto-reload:
```bash
npm run dev
```

## Core Module Usage (Programmatic)

You can also use the mapping module directly in your code:

```javascript
const mappingModule = require('./src/mappingModule');

const mapping = {
  "e_name": "{{name}}",
  "ageOfEmp": "{{age}}"
};

const fields = {
  "name": "John Doe",
  "age": "30"
};

const queryString = mappingModule.webform_mapping(
  mapping,
  fields,
  "employee_data"
);

console.log(queryString);
```

## Core Functions Reference

This section documents the main internal functions that power the mapping module.

### Main Entry Point

#### `webform_mapping(mapping, fields, indexName, fieldName = null)`

**Purpose**: Primary function that processes mapping and generates Elasticsearch queries.

**Parameters**:
- `mapping` (Object): Mapping structure with `{{field}}` placeholders
- `fields` (Object): Field data (can contain arrays)
- `indexName` (String): Elasticsearch index name
- `fieldName` (String, optional): Specific field to extract

**Returns**:
- If `fieldName` provided: `{field: string, value: any}` or `{error: string}`
- Otherwise: ES bulk insert query string

**Location**: `src/mappingModule.js:15-32`

**Example**:
```javascript
// Full query generation
const query = mappingModule.webform_mapping(mapping, fields, "my_index");

// Field extraction
const result = mappingModule.webform_mapping(mapping, fields, null, "e_name");
// Returns: {field: "e_name", value: "John"}
```

---

### Core Processing Engine

#### `processMapping(obj, fields)`

**Purpose**: Core engine that recursively processes mapping objects and replaces placeholders.

**How it works**:
- Detects exact placeholders: `"{{name}}"` → extracts field value
- Handles partial placeholders: `"EMP-{{id}}"` → calls `replacePlaceholders()`
- Expands arrays automatically when array fields detected
- Processes nested objects recursively

**Location**: `src/mappingModule.js:143-198`

**Example**:
```javascript
const processed = processMapping({"name": "{{user_name}}"}, {"user_name": "John"});
// Returns: {"name": "John"}
```

---

#### `replacePlaceholders(str, fields, arrayIndex = null)`

**Purpose**: Replaces all `{{placeholder}}` patterns in a string with actual values.

**Supports**:
- Single placeholder: `"{{name}}"` → `"John"`
- Multiple placeholders: `"{{first}}-{{last}}"` → `"John-Doe"`
- Prefix/suffix: `"EMP-{{id}}"` → `"EMP-123"`
- Array indexing: When `arrayIndex` provided, uses indexed values

**Location**: `src/mappingModule.js:114-135`

**Example**:
```javascript
replacePlaceholders("Employee: {{name}}, Age: {{age}}", {name: "John", age: "30"});
// Returns: "Employee: John, Age: 30"
```

---

#### `expandArrayTemplate(template, arrayFields, fields)`

**Purpose**: Expands array template based on array field values.

**How it works**:
1. Finds maximum length among all array fields
2. Creates template instance for each array index
3. Replaces placeholders with indexed values
4. Returns expanded array

**Location**: `src/mappingModule.js:263-283`

**Example**:
```javascript
// Template
const template = {city: "{{cities}}", zip: "{{zips}}"};
const fields = {cities: ["NYC", "LA"], zips: ["10001", "90001"]};

// Result
[
  {city: "NYC", zip: "10001"},
  {city: "LA", zip: "90001"}
]
```

---

#### `extractField(mapping, fields, fieldName)`

**Purpose**: Extracts and validates a specific field from the mapping.

**Features**:
- Checks if field exists in mapping
- Finds all required placeholders
- Validates that all required fields exist
- Returns detailed error messages for missing fields

**Location**: `src/mappingModule.js:41-76`

**Returns**:
```javascript
// Success
{field: "e_name", value: "John"}

// Error
{error: "Field 'xyz' does not exist in mapping"}
{error: "Required fields {{name}}, {{age}} do not exist in fields array"}
```

---

### Query Generation

#### `generateESQuery(document, indexName)`

**Purpose**: Generates Elasticsearch bulk insert query in newline-delimited JSON format.

**Location**: `src/mappingModule.js:355-367`

**Output Format**:
```json
{"index":{"_index":"employee_data"}}
{"e_name":"John","age":"30"}
```

---

#### `generateESUpdateQuery(document, indexName, docId)`

**Purpose**: Generates Elasticsearch bulk update query with upsert.

**Location**: `src/mappingModule.js:376-392`

**Output Format**:
```json
{"update":{"_index":"employee_data","_id":"doc123"}}
{"doc":{"e_name":"John"},"doc_as_upsert":true}
```

---

### Helper Functions

#### `findPlaceholders(obj)`
- **Purpose**: Recursively finds all `{{placeholder}}` patterns in an object
- **Returns**: Array of unique placeholder names
- **Location**: `src/mappingModule.js:83-105`

#### `getFieldValue(fieldName, fields)`
- **Purpose**: Retrieves field value, supports array indexing like `field[0]`
- **Returns**: Field value or null
- **Location**: `src/mappingModule.js:206-221`

#### `detectArrayFields(template, fields)`
- **Purpose**: Detects which placeholders in template reference array fields
- **Returns**: Array of field names that are arrays
- **Location**: `src/mappingModule.js:229-254`

#### `expandTemplateForIndex(obj, arrayFields, index, fields)`
- **Purpose**: Expands template for a specific array index
- **Returns**: Object with indexed values
- **Location**: `src/mappingModule.js:293-347`

---

### Execution Flow

```
1. User Request (Web UI or API)
   ↓
2. POST /api/map (Express endpoint)
   ↓
3. Input validation & JSON parsing
   ↓
4. webform_mapping(mapping, fields, indexName, fieldName?)
   ↓
5. If fieldName provided:
   → extractField() → Validate → Return {field, value}

6. Otherwise:
   ↓
7. processMapping(mapping, fields)
   ↓
8. For each value in mapping:
   - If string with {{}} → replacePlaceholders()
   - If array with placeholders → detectArrayFields()
   - If array fields found → expandArrayTemplate()
   - If nested object → processMapping() (recursive)
   ↓
9. generateESQuery(document, indexName)
   ↓
10. Return ES bulk query string
    ↓
11. Response sent to client
```

---

### API Endpoints

#### `POST /api/map`
**Purpose**: Process mapping and generate Elasticsearch query

**Request Body**:
```json
{
  "mapping": {...},
  "fields": {...},
  "indexName": "my_index",
  "operationType": "insert|update",
  "docId": "optional_doc_id",
  "fieldName": "optional_field_name"
}
```

**Location**: `src/index.js:21-100`

---

#### `GET /api/example`
**Purpose**: Get example mapping and field data for testing

**Location**: `src/index.js:103-135`

---

#### `GET /docs/:filename`
**Purpose**: Serve markdown documentation files

**Supported Files**:
- DEVELOPER_GUIDE.md
- MODULE_OVERVIEW.md
- FIELD_EXTRACTION_GUIDE.md
- PARTIAL_PLACEHOLDERS_EXAMPLES.md
- QUICK_START.md
- README.md
- UI_DESIGN_IMPROVEMENTS.md

**Location**: `src/index.js:144-170`

**Example**: `http://localhost:8080/docs/DEVELOPER_GUIDE.md`

---

#### `GET /health`
**Purpose**: Health check endpoint

**Returns**: `{status: "ok", timestamp: "..."}`

**Location**: `src/index.js:139-141`

---

## Features in Detail

### 1. Simple Field Replacement
Replace placeholders with string values:
```json
"name": "{{user_name}}" → "name": "John Doe"
```

### 2. Array Fields
Handle array data:
```json
"tags": ["{{categories}}"] → "tags": ["tech", "news", "updates"]
```

### 3. Nested Objects
Support complex nested structures:
```json
{
  "user": {
    "profile": {
      "name": "{{name}}"
    }
  }
}
```

### 4. Array Expansion
Automatically expand arrays with multiple fields:
```json
// Template
"addresses": [{"street": "{{streets}}", "city": "{{cities}}"}]

// Result
"addresses": [
  {"street": "Street 1", "city": "City 1"},
  {"street": "Street 2", "city": "City 2"}
]
```

## Troubleshooting

### Port already in use
If port 8080 is already in use, change it in docker-compose.yml:
```yaml
ports:
  - "8081:3000"
```

### Container fails to start
Check Docker logs:
```bash
docker-compose logs
```

### Cannot parse JSON
Make sure your JSON is valid. Use a JSON validator or the web interface which validates automatically.

## License

ISC

## Author

Created for Elasticsearch data mapping and transformation.
