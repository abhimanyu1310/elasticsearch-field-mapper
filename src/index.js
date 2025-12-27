const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const mappingModule = require('./mappingModule');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(path.join(__dirname, '../public')));

// Home route - serve HTML interface
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// API endpoint to process mapping
app.post('/api/map', (req, res) => {
    try {
        const { mapping, fields, indexName, operationType, docId, fieldName } = req.body;

        // Validate inputs
        if (!mapping || !fields) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameters: mapping or fields'
            });
        }

        // indexName is required only when not extracting a specific field
        if (!fieldName && !indexName) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameter: indexName'
            });
        }

        // Parse JSON strings if needed
        let parsedMapping = typeof mapping === 'string' ? JSON.parse(mapping) : mapping;
        let parsedFields = typeof fields === 'string' ? JSON.parse(fields) : fields;

        // If fieldName is provided, extract just that field
        if (fieldName) {
            const result = mappingModule.webform_mapping(parsedMapping, parsedFields, indexName, fieldName);

            // Check if there's an error in the result
            if (result.error) {
                return res.status(400).json({
                    success: false,
                    error: result.error
                });
            }

            return res.json({
                success: true,
                data: result
            });
        }

        // Process the mapping
        let queryString;
        if (operationType === 'update' && docId) {
            queryString = mappingModule.generateESUpdateQuery(
                mappingModule.processMapping(parsedMapping, parsedFields),
                indexName,
                docId
            );
        } else {
            queryString = mappingModule.webform_mapping(parsedMapping, parsedFields, indexName);
        }

        // Parse the result to show both formatted and raw query
        const lines = queryString.trim().split('\n');
        const actionLine = JSON.parse(lines[0]);
        const documentLine = JSON.parse(lines[1]);

        res.json({
            success: true,
            data: {
                action: actionLine,
                document: documentLine,
                bulkQuery: queryString,
                formatted: {
                    action: JSON.stringify(actionLine, null, 2),
                    document: JSON.stringify(documentLine, null, 2)
                }
            }
        });

    } catch (error) {
        console.error('Error processing mapping:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// API endpoint to test with example data
app.get('/api/example', (req, res) => {
    const exampleMapping = {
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
    };

    const exampleFields = {
        "name": "Abhimanyu",
        "age": "30",
        "gender": "male",
        "company": ["A", "B", "C"],
        "area": ["near this", "near that", "behind it"],
        "location": ["Jaipur", "Delhi", "Bikaner"]
    };

    res.json({
        success: true,
        data: {
            mapping: exampleMapping,
            fields: exampleFields,
            indexName: "employee_data"
        }
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve markdown documentation files
app.get('/docs/:filename', (req, res) => {
    try {
        const filename = req.params.filename;

        // Security: Only allow .md files
        if (!filename.endsWith('.md')) {
            return res.status(400).send('Only markdown files are allowed');
        }

        // Construct the file path (docs are in project root)
        const filePath = path.join(__dirname, '..', filename);

        // Check if file exists
        if (!fs.existsSync(filePath)) {
            return res.status(404).send('Documentation file not found');
        }

        // Read and serve the file with appropriate content type
        const content = fs.readFileSync(filePath, 'utf8');
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
        res.send(content);

    } catch (error) {
        console.error('Error serving documentation:', error);
        res.status(500).send('Error loading documentation');
    }
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║  Elasticsearch Mapping Module Server                      ║
║  Status: Running                                           ║
║  Port: ${PORT}                                             ║
║  URL: http://localhost:${PORT}                            ║
╚════════════════════════════════════════════════════════════╝
    `);
});

module.exports = app;
