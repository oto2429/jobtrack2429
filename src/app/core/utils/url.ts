import { Router } from '@angular/router';

/** Current URL with one extra query param, used as the returnUrl that resumes an action after login. */
export function currentUrlWith(router: Router, key: string, value: string | number): string {
  const tree = router.parseUrl(router.url);
  tree.queryParams = { ...tree.queryParams, [key]: String(value) };
  return router.serializeUrl(tree);
}
