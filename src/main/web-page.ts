/**
 * Marks a class as a Web Page used in PageRegistry discovery.
 * Adds metadata so the framework can auto-register the page.
 */
export function webPage(target: Function) {
  Reflect.defineMetadata("isWebPage", true, target);
}