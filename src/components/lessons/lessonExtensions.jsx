import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import {
  CalloutNodeView,
  FigureImageView,
  VideoEmbedView,
  MathFormulaView,
} from './LessonNodeViews';

export const CalloutExtension = Node.create({
  name: 'calloutBox',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      variant: { default: 'note' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-callout]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-callout': HTMLAttributes.variant }), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CalloutNodeView);
  },
});

export const FigureImageExtension = Node.create({
  name: 'figureImage',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: '' },
      alt: { default: '' },
      caption: { default: '' },
      width: { default: '100%' },
    };
  },

  parseHTML() {
    return [{ tag: 'figure[data-figure-image]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['figure', mergeAttributes(HTMLAttributes, { 'data-figure-image': 'true' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(FigureImageView);
  },
});

export const VideoEmbedExtension = Node.create({
  name: 'videoEmbed',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      url: { default: '' },
      caption: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-video-embed]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-video-embed': 'true' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(VideoEmbedView);
  },
});

export const MathFormulaExtension = Node.create({
  name: 'mathFormula',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      latex: { default: '\\frac{a}{b}' },
      display: { default: false },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-math-formula]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-math-formula': HTMLAttributes.latex })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MathFormulaView);
  },
});
