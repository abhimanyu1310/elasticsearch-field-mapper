/**
 * Elasticsearch Mapping Module
 * Maps data fields to Elasticsearch index structure with placeholder replacement
 */

class MappingModule {
    /**
     * Main function to map fields to ES structure
     * @param {Object} mapping - Mapping structure with {{field}} placeholders
     * @param {Object} fields - Field data (can contain arrays)
     * @param {String} indexName - Elasticsearch index name
     * @param {String} fieldName - Optional: specific field to extract
     * @returns {String|Object} - ES bulk insert query string or specific field value
     */
    webform_mapping(mapping, fields, indexName, fieldName = null) {
        try {
            // If fieldName is provided, extract and return just that field
            if (fieldName) {
                return this.extractField(mapping, fields, fieldName);
            }

            // Deep clone the mapping to avoid mutation
            const processedMapping = this.processMapping(mapping, fields);

            // Generate ES bulk insert query
            const queryString = this.generateESQuery(processedMapping, indexName);

            return queryString;
        } catch (error) {
            throw new Error(`Mapping error: ${error.message}`);
        }
    }

    /**
     * Extract a specific field from mapping
     * @param {Object} mapping - Mapping structure with {{field}} placeholders
     * @param {Object} fields - Field data
     * @param {String} fieldName - Field name to extract
     * @returns {Object} - {field: string, value: any} or {error: string}
     */
    extractField(mapping, fields, fieldName) {
        // Check if field exists in mapping
        if (!mapping.hasOwnProperty(fieldName)) {
            return {
                error: `Field "${fieldName}" does not exist in mapping`
            };
        }

        // Get the field's mapping template
        const fieldMapping = mapping[fieldName];

        // Find all placeholders required for this field
        const requiredPlaceholders = this.findPlaceholders(fieldMapping);

        // Validate that all required fields exist
        const missingFields = [];
        for (const placeholder of requiredPlaceholders) {
            if (!fields.hasOwnProperty(placeholder)) {
                missingFields.push(`{{${placeholder}}}`);
            }
        }

        if (missingFields.length > 0) {
            return {
                error: `Required fields ${missingFields.join(', ')} do not exist in fields array`
            };
        }

        // Process the field mapping
        const processedValue = this.processMapping(fieldMapping, fields);

        return {
            field: fieldName,
            value: processedValue
        };
    }

    /**
     * Find all placeholders in a mapping structure
     * @param {*} obj - Object to search
     * @returns {Array} - Array of unique placeholder names
     */
    findPlaceholders(obj) {
        const placeholders = new Set();

        const search = (item) => {
            if (typeof item === 'string') {
                // Find all placeholders like {{field_name}}
                const matches = item.matchAll(/{{([^{}]+)}}/g);
                for (const match of matches) {
                    const fieldName = match[1].trim();
                    // Remove array index notation if present
                    const baseName = fieldName.replace(/\[\d+\]$/, '');
                    placeholders.add(baseName);
                }
            } else if (Array.isArray(item)) {
                item.forEach(element => search(element));
            } else if (item !== null && typeof item === 'object') {
                Object.values(item).forEach(value => search(value));
            }
        };

        search(obj);
        return Array.from(placeholders);
    }

    /**
     * Replace all placeholders in a string with field values
     * @param {String} str - String with placeholders
     * @param {Object} fields - Field data
     * @param {Number} arrayIndex - Optional index for array fields
     * @returns {String} - String with placeholders replaced
     */
    replacePlaceholders(str, fields, arrayIndex = null) {
        return str.replace(/{{(.+?)}}/g, (match, fieldName) => {
            fieldName = fieldName.trim();

            // If array index is provided, try to get indexed value
            if (arrayIndex !== null) {
                const baseName = fieldName.replace(/\[\d+\]$/, '');
                if (fields[baseName] && Array.isArray(fields[baseName])) {
                    return fields[baseName][arrayIndex] !== undefined ? fields[baseName][arrayIndex] : '';
                }
            }

            const value = this.getFieldValue(fieldName, fields);

            // If value is an array (when used in partial placeholder), join with comma
            if (Array.isArray(value)) {
                return value.join(', ');
            }

            return value !== null && value !== undefined ? value : '';
        });
    }

    /**
     * Process the mapping object and replace placeholders
     * @param {*} obj - Object to process
     * @param {Object} fields - Field data
     * @returns {*} - Processed object with values replaced
     */
    processMapping(obj, fields) {
        if (typeof obj === 'string') {
            // Check if string contains any placeholders
            if (obj.includes('{{')) {
                // Check if it's ONLY a placeholder (exact match)
                // Use [^{}]+ to ensure content doesn't contain braces
                const exactMatch = obj.match(/^{{([^{}]+)}}$/);
                if (exactMatch) {
                    const fieldName = exactMatch[1].trim();
                    return this.getFieldValue(fieldName, fields);
                }
                // Otherwise replace all placeholders within the string
                return this.replacePlaceholders(obj, fields);
            }
            return obj;
        }

        if (Array.isArray(obj)) {
            // Check if this is a simple array with a single placeholder for an array field
            if (obj.length === 1 && typeof obj[0] === 'string') {
                const placeholderMatch = obj[0].match(/^{{([^{}]+)}}$/);
                if (placeholderMatch) {
                    const fieldName = placeholderMatch[1].trim();
                    const fieldValue = this.getFieldValue(fieldName, fields);
                    // If the field is an array, return it directly
                    if (Array.isArray(fieldValue)) {
                        return fieldValue;
                    }
                }
            }

            // Check if this array contains template objects with placeholders
            if (obj.length === 1 && typeof obj[0] === 'object') {
                const template = obj[0];
                const arrayFields = this.detectArrayFields(template, fields);

                if (arrayFields.length > 0) {
                    // Expand the array based on the array fields
                    return this.expandArrayTemplate(template, arrayFields, fields);
                }
            }

            // Regular array processing
            return obj.map(item => this.processMapping(item, fields));
        }

        if (obj !== null && typeof obj === 'object') {
            const result = {};
            for (const [key, value] of Object.entries(obj)) {
                result[key] = this.processMapping(value, fields);
            }
            return result;
        }

        return obj;
    }

    /**
     * Get field value from fields object
     * @param {String} fieldName - Field name (can have array index like field[0])
     * @param {Object} fields - Fields object
     * @returns {*} - Field value
     */
    getFieldValue(fieldName, fields) {
        // Check if field name has array index like field[0]
        const arrayMatch = fieldName.match(/^(.+?)\[(\d+)\]$/);

        if (arrayMatch) {
            const baseName = arrayMatch[1];
            const index = parseInt(arrayMatch[2]);

            if (fields[baseName] && Array.isArray(fields[baseName])) {
                return fields[baseName][index];
            }
            return null;
        }

        return fields[fieldName] !== undefined ? fields[fieldName] : null;
    }

    /**
     * Detect which fields in the template are arrays
     * @param {Object} template - Template object
     * @param {Object} fields - Fields object
     * @returns {Array} - Array of field names that are arrays
     */
    detectArrayFields(template, fields) {
        const arrayFields = [];

        const findPlaceholders = (obj) => {
            if (typeof obj === 'string') {
                // Find ALL placeholders in the string (including partial ones)
                const matches = obj.matchAll(/{{(.+?)}}/g);
                for (const match of matches) {
                    const fieldName = match[1].trim();
                    // Remove any array index notation for detection
                    const baseName = fieldName.replace(/\[\d+\]$/, '');

                    if (fields[baseName] && Array.isArray(fields[baseName]) && !arrayFields.includes(baseName)) {
                        arrayFields.push(baseName);
                    }
                }
            } else if (Array.isArray(obj)) {
                obj.forEach(item => findPlaceholders(item));
            } else if (obj !== null && typeof obj === 'object') {
                Object.values(obj).forEach(value => findPlaceholders(value));
            }
        };

        findPlaceholders(template);
        return arrayFields;
    }

    /**
     * Expand array template based on array fields
     * @param {Object} template - Template object with placeholders
     * @param {Array} arrayFields - Array of field names that are arrays
     * @param {Object} fields - Fields object
     * @returns {Array} - Expanded array
     */
    expandArrayTemplate(template, arrayFields, fields) {
        // Get the maximum length among all array fields
        const maxLength = Math.max(
            ...arrayFields.map(fieldName =>
                Array.isArray(fields[fieldName]) ? fields[fieldName].length : 0
            )
        );

        const result = [];

        for (let i = 0; i < maxLength; i++) {
            // Create a copy of fields with array indices
            const indexedFields = { ...fields };

            // Create a modified template for this iteration
            const expandedItem = this.expandTemplateForIndex(template, arrayFields, i, fields);
            result.push(expandedItem);
        }

        return result;
    }

    /**
     * Expand a template for a specific array index
     * @param {*} obj - Object to expand
     * @param {Array} arrayFields - Array field names
     * @param {Number} index - Current index
     * @param {Object} fields - Fields object
     * @returns {*} - Expanded object
     */
    expandTemplateForIndex(obj, arrayFields, index, fields) {
        if (typeof obj === 'string') {
            // Check if string contains placeholders
            if (obj.includes('{{')) {
                // Check if it's ONLY a placeholder (exact match)
                const exactMatch = obj.match(/^{{([^{}]+)}}$/);
                if (exactMatch) {
                    const fieldName = exactMatch[1].trim();
                    const baseName = fieldName.replace(/\[\d+\]$/, '');

                    // If this is an array field, use the index
                    if (arrayFields.includes(baseName)) {
                        if (fields[baseName] && Array.isArray(fields[baseName])) {
                            return fields[baseName][index] !== undefined ? fields[baseName][index] : null;
                        }
                    }

                    // Otherwise, use the field value as is
                    return this.getFieldValue(fieldName, fields);
                }

                // Handle partial placeholders (with prefix/suffix or multiple placeholders)
                return obj.replace(/{{(.+?)}}/g, (match, fieldName) => {
                    fieldName = fieldName.trim();
                    const baseName = fieldName.replace(/\[\d+\]$/, '');

                    // If this is an array field, use the index
                    if (arrayFields.includes(baseName)) {
                        if (fields[baseName] && Array.isArray(fields[baseName])) {
                            return fields[baseName][index] !== undefined ? fields[baseName][index] : '';
                        }
                    }

                    // Otherwise, use the field value as is
                    const value = this.getFieldValue(fieldName, fields);
                    return value !== null && value !== undefined ? value : '';
                });
            }
            return obj;
        }

        if (Array.isArray(obj)) {
            return obj.map(item => this.expandTemplateForIndex(item, arrayFields, index, fields));
        }

        if (obj !== null && typeof obj === 'object') {
            const result = {};
            for (const [key, value] of Object.entries(obj)) {
                result[key] = this.expandTemplateForIndex(value, arrayFields, index, fields);
            }
            return result;
        }

        return obj;
    }

    /**
     * Generate Elasticsearch bulk insert/update query string
     * @param {Object} document - Processed document
     * @param {String} indexName - Index name
     * @returns {String} - ES bulk query string
     */
    generateESQuery(document, indexName) {
        // ES Bulk API format
        const action = {
            index: {
                _index: indexName
            }
        };

        // Return formatted bulk query
        const bulkQuery = JSON.stringify(action) + '\n' + JSON.stringify(document) + '\n';

        return bulkQuery;
    }

    /**
     * Generate update query instead of insert
     * @param {Object} document - Processed document
     * @param {String} indexName - Index name
     * @param {String} docId - Document ID for update
     * @returns {String} - ES bulk update query string
     */
    generateESUpdateQuery(document, indexName, docId) {
        const action = {
            update: {
                _index: indexName,
                _id: docId
            }
        };

        const updateDoc = {
            doc: document,
            doc_as_upsert: true
        };

        const bulkQuery = JSON.stringify(action) + '\n' + JSON.stringify(updateDoc) + '\n';

        return bulkQuery;
    }
}

module.exports = new MappingModule();
