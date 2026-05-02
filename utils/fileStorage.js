const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, '..', 'data');

function readJSONFile(filename) {
  const filePath = path.join(dataPath, filename);
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeJSONFile(filename, data) {
  const filePath = path.join(dataPath, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

module.exports = {
  readJSONFile,
  writeJSONFile
};
