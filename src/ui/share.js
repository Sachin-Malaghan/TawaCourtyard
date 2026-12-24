import { renderer } from '../art/engine.js';
import { draw } from '../art/render.js';
import { runtime as state, interfaceState as ui } from '../core/session.js';
import { cityRank } from '../core/engagement.js';
import { ranks, stats } from '../content/engagement.js';
import { venues } from '../content/venues.js';
import { button, copy, element, notify } from './components.js';

// A portrait picture suits chats and stories. It holds the 3D view and three
// lines about the city: no controls, balance, date or device details.
const width = 1080,
  height = 1350,
  band = 210;

const plural = (n, one) => n.toLocaleString('en-US') + ' ' + one + (n === 1 ? '' : 's');
export function caption(p) {
  const cafes = stats.cafes(p),
    districts = stats.districts(p);
  return {
    title: ranks[cityRank(p) - 1][0],
    detail: [
      cafes ? plural(cafes, 'café') : venues[0].name,
      ...(districts ? [plural(districts, 'district')] : []),
      plural(p.orders, 'meal') + ' served',
    ].join(' · '),
  };
}
export const message = (p) => {
  const { title, detail } = caption(p);
  return 'My ' + title + ' in Tawa Courtyard: ' + detail + '.';
};

// Draw and copy in one go. The browser clears the 3D canvas after each frame.
export function takePicture() {
  const { p } = state.sim,
    out = document.createElement('canvas'),
    c = out.getContext('2d'),
    from = renderer.domElement;
  out.width = width;
  out.height = height;
  draw(state.sim, 0);
  const tall = height - band,
    scale = Math.max(width / from.width, tall / from.height),
    w = width / scale,
    h = tall / scale;
  c.drawImage(from, (from.width - w) / 2, (from.height - h) / 2, w, h, 0, 0, width, tall);
  c.fillStyle = '#083746';
  c.fillRect(0, tall, width, band);
  c.fillStyle = '#ffbc57';
  c.fillRect(0, tall, width, 8);
  const { title, detail } = caption(p),
    line = (words, y, size, colour, weight = 700) => {
      c.fillStyle = colour;
      do c.font = weight + ' ' + size + 'px system-ui, sans-serif';
      while (c.measureText(words).width > width - 96 && --size > 20);
      c.fillText(words, 48, y);
    };
  line(title, tall + 84, 60, '#ffffff', 800);
  line(detail, tall + 134, 36, '#d6ece8', 500);
  line('Tawa Courtyard', tall + 180, 30, '#ffbc57');
  return out;
}

const file = 'tawa-courtyard.jpg';
// Android hands the picture to the phone's own share menu. Browsers use theirs,
// or save the picture when they have none. The game itself sends nothing.
export async function sharePicture(picture, words) {
  // Slow phones take a moment, so answer the tap at once.
  notify('Opening the share menu');
  const url = picture.toDataURL('image/jpeg', 0.9);
  if (window.TawaShare) {
    if (!window.TawaShare.picture(url.slice(url.indexOf(',') + 1), words))
      notify('The picture could not be shared');
    return;
  }
  const blob = await new Promise((done) => picture.toBlob(done, 'image/jpeg', 0.9));
  const files = [new File([blob], file, { type: 'image/jpeg' })];
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, text: words });
      return;
    } catch (e) {
      // Closing the share menu is a choice, not a fault.
      if (e.name === 'AbortError') return;
    }
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = file;
  link.click();
  notify('Picture saved');
}

export function sharePanel(host) {
  const { p } = state.sim,
    picture = takePicture(),
    img = element(host, 'img', 'postcard', '');
  img.id = 'postcard';
  img.alt = message(p);
  img.src = picture.toDataURL('image/jpeg', 0.85);
  button(host, 'Share picture', () => sharePicture(picture, message(p)), 'wide hot').id = 'sendPicture';
  copy(
    host,
    ui.mode === 'follow'
      ? 'The picture shows your current view. Close this and tap Land for the whole property.'
      : 'The picture shows your current view.',
  );
}
