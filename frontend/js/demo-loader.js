/*
  Opening a page straight from the folder (file://) means no Java server is answering /api/..., so the pages would
  be empty. In that case this loader switches on the in-browser demo backend (demo/mock-backend.js) so the whole
  interface can still be clicked through. With the Java server running (http://localhost:8080) nothing happens.
  Must run right after js/api.js and before js/layout.js.
*/
(function () {
  if (location.protocol === 'file:') {
    document.write('<script src="demo/mock-backend.js"><\/script>');
  }
})();
