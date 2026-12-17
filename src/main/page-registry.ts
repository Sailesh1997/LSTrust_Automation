import fs from "fs";
import path from "path";
import "reflect-metadata";
import { Page } from "@playwright/test";
import { AbstractPage } from "./abstract-page";

/**
 * A global container holding registered page objects by name.
 * Key: Page name returned from `pageInstance.name()`
 * Value: Instance of an AbstractPage implementation
 */
const REGISTERED_PAGES: Record<string, AbstractPage> = {};

/**
 * PageRegistry is responsible for:
 *  - Discovering and loading all Page Object classes from a directory
 *  - Creating instances of those classes dynamically at runtime
 *  - Storing them by name for quick access inside test steps
 *
 * Pages must be decorated (e.g., @WebPage) with metadata "isWebPage"
 * so Registry knows which exported classes to register.
 *
 * This approach eliminates hard-coded imports and enables full Page
 * object resolution by string names in Cucumber steps.
 */
export class PageRegistry {
  private constructor() {};

  /**
   * Dynamically scans the provided directory for .ts files,
   * loads any exported class marked as a Web Page with metadata,
   * and initializes it with the given Playwright Page instance.
   *
   * @param page The Playwright Page instance shared across the test
   * @param pagesDir Root folder path where Page Object files exist
   */
  static async init(page: Page, pagesDir: string) {
    const files = PageRegistry.getAllFiles(pagesDir, ".ts");

    for (const file of files) {
      const modulePath = path.resolve(file);
      const imported = await require(modulePath);

      for (const exportedName in imported) {
        const PageClass = imported[exportedName];

        // Check if class has metadata marking it as a Page
        if (Reflect.getMetadata("isWebPage", PageClass)) {
          const pageInstance: AbstractPage = new PageClass(page);

          // Register page using the name defined in its implementation
          REGISTERED_PAGES[pageInstance.name()] = pageInstance;
        };
      };
    };
  };

  /**
   * Fetches a previously registered page instance by its name.
   *
   * @param pageName The name returned by the Page's name() method
   * @returns Matching AbstractPage instance or undefined if not found
   */
  static getPageByName(pageName: string): AbstractPage | undefined {
    return REGISTERED_PAGES[pageName];
  };

  /**
   * Recursively collects all files matching a specific extension inside a directory.
   *
   * @param dir The folder path to search
   * @param ext File extension filter (example: ".ts")
   * @param files Internal accumulator array used for recursion
   * @returns Array of absolute file paths
   */
  private static getAllFiles(dir: string, ext: string, files: string[] = []): string[] {
    const items = fs.readdirSync(dir);

    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);

      stat.isDirectory()
        ? PageRegistry.getAllFiles(fullPath, ext, files)
        : fullPath.endsWith(ext) && files.push(fullPath);
    };

    return files;
  };
};