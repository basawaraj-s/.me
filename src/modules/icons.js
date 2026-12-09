import {
  createIcons,
  User,
  Folder,
  Briefcase,
  Download,
  RotateCw,
  Sun,
  Moon,
  Linkedin,
  Github,
  Mail,
} from 'lucide';

const requiredIcons = {
  User,
  Folder,
  Briefcase,
  Download,
  RotateCw,
  Sun,
  Moon,
  Linkedin,
  Github,
  Mail,
};

/**
 * Replaces declared icon placeholders with accessible inline Lucide SVGs.
 *
 * @returns {void}
 */
export function initIcons() {
  try {
    createIcons({
      icons: requiredIcons,
      nameAttr: 'data-lucide',
      attrs: {
        'stroke-width': 1.8,
      },
    });
  } catch (e) {
    console.warn('[Lucide] Error creating icons:', e);
  }
}
