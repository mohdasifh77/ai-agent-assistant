const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const logger = require('../models/logger');

const SANDBOX_DIR = './data/sandbox';
const TIMEOUT_MS = 10000;

// Blocked imports for security
const BLOCKED_PATTERNS = [
  'import os', 'import sys', 'import subprocess', 'import shutil',
  '__import__', 'exec(', 'eval(', 'open(', 'os.system',
  'import socket', 'import requests', 'import urllib'
];

const codeRunnerTool = {
  name: 'code_runner',
  async execute({ code, language = 'python' }) {
    if (!fs.existsSync(SANDBOX_DIR)) fs.mkdirSync(SANDBOX_DIR, { recursive: true });

    // Security check
    const lowerCode = code.toLowerCase();
    for (const pattern of BLOCKED_PATTERNS) {
      if (lowerCode.includes(pattern.toLowerCase())) {
        return {
          error: `Security restriction: '${pattern}' is not allowed in sandboxed execution.`,
          blocked: true
        };
      }
    }

    if (language !== 'python') {
      return { error: `Only Python is supported for sandbox execution. Language: ${language}` };
    }

    const fileId = uuidv4().replace(/-/g, '');
    const filePath = path.join(SANDBOX_DIR, `${fileId}.py`);

    // Wrap code with safety imports
    const safeCode = `
import math
import json
import re
import datetime
import itertools
import functools
import collections
import random
import statistics
import string

${code}
`;

    try {
      fs.writeFileSync(filePath, safeCode);

      const result = execSync(`python3 "${filePath}"`, {
        timeout: TIMEOUT_MS,
        encoding: 'utf8',
        maxBuffer: 1024 * 1024 // 1MB max output
      });

      return {
        output: result.trim(),
        language: 'python',
        success: true
      };

    } catch (error) {
      if (error.code === 'ETIMEDOUT') {
        return { error: 'Code execution timed out (10 second limit)', timeout: true };
      }
      return {
        error: error.stderr || error.message,
        success: false
      };
    } finally {
      try { fs.unlinkSync(filePath); } catch {}
    }
  }
};

module.exports = codeRunnerTool;
