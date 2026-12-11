import { formatChord, formatNote, type NotationStyle } from '../../core/notation/index.ts';
import type { Block, Inline } from '../../lessons/lesson-text.ts';
import styles from './lessons.module.css';

interface LessonTextProps {
  readonly blocks: readonly Block[];
  readonly notation: NotationStyle;
}

/** The text of a lesson, with notes and chords in the notation the user chose (ADR-0008). */
export function LessonText({ blocks, notation }: LessonTextProps) {
  return (
    <div className={styles.text}>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case 'heading':
            return <h3 key={index}>{inlines(block.children, notation)}</h3>;
          case 'paragraph':
            return <p key={index}>{inlines(block.children, notation)}</p>;
          case 'list': {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{inlines(item, notation)}</li>
                ))}
              </List>
            );
          }
        }
      })}
    </div>
  );
}

function inlines(children: readonly Inline[], notation: NotationStyle) {
  return children.map((child, index) => {
    switch (child.kind) {
      case 'text':
        return child.text;
      case 'strong':
        return <strong key={index}>{inlines(child.children, notation)}</strong>;
      case 'emphasis':
        return <em key={index}>{inlines(child.children, notation)}</em>;
      case 'note':
        return (
          <span key={index} className={styles.name}>
            {formatNote(child.note, notation)}
          </span>
        );
      case 'chord':
        return (
          <span key={index} className={styles.name}>
            {formatChord(child, notation)}
          </span>
        );
    }
  });
}
