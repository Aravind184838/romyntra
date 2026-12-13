import XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Root path of PDD workspace
const rootPath = path.resolve(__dirname, '../../');

export const logLoginToExcel = async (user) => {
  try {
    const filePath = path.join(rootPath, 'logins.xlsx');
    const sheetName = 'Logins';
    const dataRow = {
      'User ID': user._id?.toString() || '',
      'Name': user.name || '',
      'Email': user.email || '',
      'Phone': user.phone || '',
      'Role': user.role || 'user',
      'Timestamp': new Date().toISOString().replace('T', ' ').slice(0, 19)
    };
    appendToExcelFile(filePath, sheetName, dataRow);
  } catch (error) {
    console.error('Error logging login to Excel:', error);
  }
};

export const logMessageToExcel = async (messageData) => {
  try {
    const filePath = path.join(rootPath, 'messages.xlsx');
    const sheetName = 'Messages';
    const dataRow = {
      'Message ID': messageData._id?.toString() || '',
      'Match ID': messageData.match?.toString() || '',
      'Sender ID': messageData.senderId?.toString() || messageData.sender?.toString() || '',
      'Sender Name': messageData.senderName || '',
      'Content': messageData.content || '',
      'Type': messageData.messageType || 'text',
      'Encrypted': messageData.encrypted ? 'Yes' : 'No',
      'Timestamp': new Date(messageData.createdAt || Date.now()).toISOString().replace('T', ' ').slice(0, 19)
    };
    appendToExcelFile(filePath, sheetName, dataRow);
  } catch (error) {
    console.error('Error logging message to Excel:', error);
  }
};

function appendToExcelFile(filePath, sheetName, dataRow) {
  let workbook;
  let worksheet;
  let sheetData = [];

  if (fs.existsSync(filePath)) {
    try {
      workbook = XLSX.readFile(filePath);
      worksheet = workbook.Sheets[sheetName];
      if (worksheet) {
        sheetData = XLSX.utils.sheet_to_json(worksheet);
      }
    } catch (err) {
      console.error('Error reading Excel file, creating new:', err);
      workbook = XLSX.utils.book_new();
    }
  } else {
    workbook = XLSX.utils.book_new();
  }

  sheetData.push(dataRow);
  worksheet = XLSX.utils.json_to_sheet(sheetData);

  if (workbook.Sheets[sheetName]) {
    workbook.Sheets[sheetName] = worksheet;
  } else {
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  }

  XLSX.writeFile(workbook, filePath);
}
