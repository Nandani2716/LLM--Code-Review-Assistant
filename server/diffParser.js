/**
 * Parses a raw Git unified diff text into a structured JSON structure.
 * @param {string} diffText 
 * @returns {Array} List of files with hunks and line-by-line changes.
 */
export function parseDiff(diffText) {
  if (!diffText) return [];
  const lines = diffText.split(/\r?\n/);
  const files = [];
  let currentFile = null;
  let currentChunk = null;

  let oldLine = 0;
  let newLine = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // File header detection
    if (line.startsWith('diff --git ')) {
      currentFile = {
        from: '',
        to: '',
        chunks: [],
        additions: 0,
        deletions: 0
      };
      files.push(currentFile);
      currentChunk = null;
      continue;
    }

    if (!currentFile) continue;

    // Extracting file names
    if (line.startsWith('--- a/')) {
      currentFile.from = line.substring(6);
      continue;
    }
    if (line.startsWith('+++ b/')) {
      currentFile.to = line.substring(6);
      continue;
    }
    if (line.startsWith('--- /dev/null')) {
      currentFile.from = '/dev/null';
      continue;
    }
    if (line.startsWith('+++ /dev/null')) {
      currentFile.to = '/dev/null';
      continue;
    }

    // Chunk/Hunk header extraction
    // Example: @@ -45,7 +45,15 @@
    if (line.startsWith('@@ ')) {
      const match = line.match(/^@@ -(\d+),?(\d*) \+(\d+),?(\d*) @@/);
      if (match) {
        oldLine = parseInt(match[1], 10);
        newLine = parseInt(match[3], 10);
        currentChunk = {
          content: line,
          oldStart: oldLine,
          oldLines: parseInt(match[2] || '1', 10),
          newStart: newLine,
          newLines: parseInt(match[4] || '1', 10),
          changes: []
        };
        currentFile.chunks.push(currentChunk);
      }
      continue;
    }

    if (!currentChunk) continue;

    // Parse line items inside hunks
    if (line.startsWith('+')) {
      currentChunk.changes.push({
        type: 'add',
        ln: newLine++,
        content: line
      });
      currentFile.additions++;
    } else if (line.startsWith('-')) {
      currentChunk.changes.push({
        type: 'del',
        ln: oldLine++,
        content: line
      });
      currentFile.deletions++;
    } else if (line.startsWith(' ') || line === '') {
      currentChunk.changes.push({
        type: 'normal',
        ln1: oldLine++,
        ln2: newLine++,
        content: line
      });
    }
  }

  // Filter out files that don't have any chunks (e.g., binaries, empty renames)
  return files.filter(f => f.chunks.length > 0);
}
