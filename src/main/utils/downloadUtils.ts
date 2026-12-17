import fs from 'fs';
import path from 'path';

/**
 * Utility methods for working with downloaded files during tests.
 *
 * The download directory is fixed relative to the project root and points to
 * `src/test/resources/downloaded_files`.
 */
export class DownloadUtils {

  static downloadDir = path.join(
    process.cwd(),
    'src',
    'test',
    'resources',
    'downloaded_files'
  );

  /**
   * Checks whether a file exists in the download directory.
   *
   * @param fileName - Name of the downloaded file to verify.
   * @returns True when the file exists, otherwise false.
   */
  static isFileDownloaded(fileName: string): boolean {

    const filePath = path.join(
      this.downloadDir,
      fileName
    );

    return fs.existsSync(filePath);
  }

  /**
   * Deletes a specific file from the download directory if it exists.
   *
   * @param fileName - Name of the file to remove.
   */
  static deleteFile(fileName: string): void {

    const filePath = path.join(
      this.downloadDir,
      fileName
    );

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  /**
   * Deletes all files in the download directory.
   *
   * If the download directory does not exist, this is a no-op.
   */
  static deleteAllFiles(): void {

    if (fs.existsSync(this.downloadDir)) {

      const files = fs.readdirSync(this.downloadDir);

      for (const file of files) {

        fs.unlinkSync(
          path.join(this.downloadDir, file)
        );
      }
    }
  }

  /**
   * Returns the size of a downloaded file in bytes.
   *
   * @param fileName - Name of the file to inspect.
   * @throws Error when the file does not exist.
   * @returns File size in bytes.
   */
  static getFileSize(fileName: string): number {

    const filePath = path.join(
      this.downloadDir,
      fileName
    );

    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${fileName}`);
    }

    return fs.statSync(filePath).size;
  }
}
