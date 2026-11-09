import { describe, expect, it } from 'vitest';
import { formatBytes, formatRelative } from '../../../shared/utils/format';
import { nameWithoutExtension, sanitizeName } from './ftp-names';
import { baseName, folderFromImagePath, mapFolderImage } from './ftp.mappers';

describe('ftp names', () => {
  it('trims, collapses spaces and strips reserved characters', () => {
    expect(sanitizeName('  My  Photo: "final"?  ')).toBe('My-Photo-final');
    expect(sanitizeName('a/b\\c*d<e>f|g')).toBe('abcdefg');
  });

  it('drops the extension', () => {
    expect(nameWithoutExtension('Style Sheet 01.JPG')).toBe('Style-Sheet-01');
    expect(nameWithoutExtension('report.final.pdf')).toBe('report.final');
  });
});

describe('format', () => {
  it('formats bytes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(160233)).toBe('156 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB');
    expect(formatBytes(1.5 * 1024 * 1024)).toBe('1.5 MB');
  });

  it('formats relative time across offsets', () => {
    const now = Date.parse('2026-11-09T09:00:00Z');
    expect(formatRelative('2026-11-09T14:55:00+06:00', now)).toBe('5 min ago');
  });
});

describe('mappers', () => {
  it('maps folder images without exposing the disk path', () => {
    const item = mapFolderImage(
      {
        fileName: 'x.jpeg',
        dbPath: 'Resources/f/x.jpeg',
        actualFullPath: 'D:/PUBLISH_ROOT/Resources/f/x.jpeg',
        fileSize: 10,
        lastModified: '2026-11-09T14:49:59+06:00',
        fileDownloadUrl: 'https://example.test/api/File/download?filePath=Resources/f/x.jpeg',
      },
      'f',
    );
    expect(item.id).toBe('Resources/f/x.jpeg');
    expect(JSON.stringify(item)).not.toContain('PUBLISH_ROOT');
    expect(item.contentType).toBe('image/jpeg');
  });

  it('reads folder and name from the returned path', () => {
    expect(baseName('Resources/folder/a.jpeg')).toBe('a.jpeg');
    expect(folderFromImagePath('Resources/folder/a.jpeg')).toBe('folder');
  });
});
