const features = document.querySelectorAll('.feature');
const pick = Math.floor(Math.random() * features.length);
features.forEach((item, i) => item.hidden = i !== pick);

for (const button of document.querySelectorAll('[data-video]')) {
  button.addEventListener('click', () => {
    // Stop any other film before starting this one.
    for (const frame of document.querySelectorAll('.film iframe')) {
      frame.previousElementSibling.hidden = false;
      frame.remove();
    }
    const frame = document.createElement('iframe');
    frame.title = button.getAttribute('aria-label');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + button.dataset.video + '?autoplay=1&playsinline=1';
    button.hidden = true;
    button.after(frame);
    frame.focus();
  });
}
