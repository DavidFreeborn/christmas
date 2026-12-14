// Surface module/network/graphics failures instead of leaving a permanent loader.
import('./main.js?v=20261214-1').catch((error) => {
  console.error('Snow Globe could not start:', error);
  const loading = document.getElementById('loading');
  loading.className = 'load-error';
  loading.replaceChildren();
  const heading = document.createElement('h2');
  heading.textContent = 'The globe could not load';
  const message = document.createElement('p');
  message.textContent = 'Reload the page to try again. If it still cannot start, open the game in a current browser with graphics acceleration enabled.';
  const back = document.createElement('a');
  back.href = '../../';
  back.textContent = 'Return to the arcade';
  loading.append(heading, message, back);
});
