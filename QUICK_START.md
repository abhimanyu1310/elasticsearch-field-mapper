# Quick Start Guide

## Your Application is Running! 🚀

The Elasticsearch Mapping Module is now running in Docker on port **8080**.

### Access the Application

Open your browser and go to:
```
http://localhost:8080
```

### What You Can Do

1. **Load Example Data**: Click the "Load Example" button to see a working example
2. **Modify Mapping**: Edit the mapping configuration with your own ES index structure
3. **Add Field Data**: Provide your actual data values
4. **Generate Query**: Click "Generate Query" to create the ES bulk query

### Example Test

The application automatically loads this example on startup:

**Mapping:**
```json
{
  "e_name": "{{name}}",
  "ageOfEmp": "{{age}}",
  "gen": "{{gender}}",
  "comp": ["{{company}}"],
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
  "name": "Abhimanyu",
  "age": "30",
  "gender": "male",
  "company": ["A", "B", "C"],
  "area": ["near this", "near that", "behind it"],
  "location": ["Jaipur", "Delhi", "Bikaner"]
}
```

**Result:**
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

### Using the API Directly

You can also use the REST API:

```bash
curl -X POST http://localhost:8080/api/map \
  -H "Content-Type: application/json" \
  -d '{
    "mapping": {"field": "{{data}}"},
    "fields": {"data": "value"},
    "indexName": "my_index"
  }'
```

### Key Features

✅ **Simple Placeholders**: Use `{{field_name}}` in your mapping
✅ **Array Support**: Automatically handles array fields
✅ **Nested Expansion**: Arrays of objects are expanded automatically
✅ **Bulk Query Format**: Generates ready-to-use ES bulk queries
✅ **Insert & Update**: Supports both operations

### Docker Commands

```bash
# Stop the application
docker-compose down

# Start again
docker-compose up -d

# View logs
docker-compose logs -f

# Rebuild after code changes
docker-compose up --build -d
```

### Port Configuration

The application runs on:
- **Container Internal Port**: 3000
- **Host Port**: 8080 (mapped from 3000)

If you need to change the port, edit `docker-compose.yml`:
```yaml
ports:
  - "YOUR_PORT:3000"
```

### Project Structure

```
workflow_mapping_v2/
├── src/
│   ├── index.js              # Express server
│   └── mappingModule.js      # Core mapping logic
├── public/
│   └── index.html            # Web interface
├── Dockerfile                # Docker configuration
├── docker-compose.yml        # Docker Compose setup
├── package.json              # Node.js dependencies
└── README.md                 # Full documentation
```

### Troubleshooting

**Container won't start?**
- Check if port 8080 is available
- Try changing the port in docker-compose.yml

**API not responding?**
- Wait a few seconds for the container to fully start
- Check logs: `docker-compose logs`

**Need to make code changes?**
- Edit the files
- Rebuild: `docker-compose up --build -d`

### Next Steps

1. Open http://localhost:8080 in your browser
2. Try the example data
3. Modify with your own ES index structure
4. Use the generated queries in your Elasticsearch operations

Enjoy! 🎉
