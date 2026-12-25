const RELOADED = 'skillcircle:reloaded';

// For <Route lazy>: downloads a page when it is first opened.
// After a new version goes online, an open tab may ask for a file that is gone.
// Loading the page again once gets the new version.
export const lazyPage = (load, name = 'default') => async () => {
  try {
    const Component = (await load())[name];
    sessionStorage.removeItem(RELOADED);
    return { Component };
  } catch (error) {
    if (sessionStorage.getItem(RELOADED)) throw error;
    sessionStorage.setItem(RELOADED, 'yes');
    window.location.reload();
    return new Promise(() => {}); // stay on the loading screen until then
  }
};
