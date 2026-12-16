import { useEffect, useState } from 'react';
import { DEFAULT_VOLUME, type AudioEngine } from '../audio/index.ts';
import { APP_NAME, DEFAULT_INSTRUMENT_ID } from '../config/app.ts';
import { APP_VERSION } from '../config/version.ts';
import type { ChordVoicing } from '../core/fretboard/index.ts';
import {
  sameTuning,
  type InstrumentDefinition,
  type KeyboardDefinition,
} from '../core/instrument/index.ts';
import { DEFAULT_NOTATION_STYLE } from '../core/notation/index.ts';
import type { Curriculum } from '../lessons/lessons.ts';
import type { PracticeExercise } from '../lessons/practice.ts';
import type { Progression } from '../lessons/progressions.ts';
import type { Technique } from '../lessons/techniques.ts';
import type { FileService, Microphone, MidiService } from '../platform/index.ts';
import {
  changeSettings,
  completeLesson,
  deleteSequence,
  localDay,
  readSequences,
  recordAnswer,
  recordGoodRound,
  renameSequence,
  replaceSequenceSteps,
  saveSequence,
  type ProgressRepository,
  type ProgressStart,
  type UserSettings,
} from '../progress/index.ts';
import styles from './app.module.css';
import { FretboardExplorer } from './fretboard/fretboard-explorer.tsx';
import type { SequenceLibrary } from './fretboard/saved-sequences.tsx';
import { LessonsView } from './lessons/lessons-view.tsx';
import { BackingTrack } from './practice/backing-track.tsx';
import { KeyboardExplorer } from './keyboard/keyboard-explorer.tsx';
import { MetronomePanel } from './metronome/metronome-panel.tsx';
import { TunerPanel } from './tuner/tuner-panel.tsx';
import { PracticeView } from './practice/practice-view.tsx';
import { StatsPanel } from './practice/stats-panel.tsx';
import { TechniqueLibrary } from './practice/technique-library.tsx';
import { t } from './strings.ts';
import { StudyBar } from './study-bar.tsx';
import { ThemeArt } from './theme/theme-art.tsx';
import { DEFAULT_THEME } from './theme/theme.ts';
import { Tabs } from './tabs.tsx';
import { TwoWaySwitch } from './two-way-switch.tsx';
import { ScoreFileView } from './score/score-file-view.tsx';
import type { CreateFileScoreRenderer, CreateScoreRenderer } from './score/score-renderer.ts';
import { ProgressFile } from './progress-file/progress-file.tsx';
import { useProgress } from './use-progress.ts';

type Area = 'explore' | 'practice' | 'lessons' | 'read' | 'tuner';

interface AppProps {
  readonly instruments: readonly InstrumentDefinition[];
  readonly voicings: readonly ChordVoicing[];
  readonly practice: readonly PracticeExercise[];
  readonly curriculum: Curriculum;
  readonly audio: AudioEngine;
  /** Draws tablature (US-701, ADR-0005). */
  readonly createScore: CreateScoreRenderer;
  /** The library of techniques (US-801), from content/techniques. */
  readonly techniques: readonly Technique[];
  /** The keyboards (US-204), from content/instruments. */
  readonly keyboards?: readonly KeyboardDefinition[] | undefined;
  /** The progressions of the backing track (US-404), from content/progressions. */
  readonly progressions?: readonly Progression[] | undefined;
  /** Draws a score file the user opens (US-703). */
  readonly createFileScore: CreateFileScoreRenderer;
  /** Opens files from the device (US-703, ADR-0007). */
  readonly files: FileService;
  /** For the tuner (US-405). */
  readonly microphone: Microphone;
  /** MIDI keyboards (US-1105), where the platform has MIDI. */
  readonly midi?: MidiService | undefined;
  readonly repository: ProgressRepository;
  /** What was saved when the app opened. */
  readonly start: ProgressStart;
}

export function App(props: AppProps) {
  const { instruments, voicings, practice, curriculum, audio, createScore, repository, start } =
    props;
  const { createFileScore, files, microphone, techniques, progressions = [] } = props;
  const { keyboards = [] } = props;
  const { progress, problem, update, replace } = useProgress(repository, start);
  const { settings } = progress;
  const theme = settings.theme ?? DEFAULT_THEME;
  const notation = settings.notationStyle ?? DEFAULT_NOTATION_STYLE;
  const volume = settings.volume ?? DEFAULT_VOLUME;
  const [area, setArea] = useState<Area>('explore');
  // The saved instrument may have left content/instruments.
  const standard = instruments.find(({ id }) => id === DEFAULT_INSTRUMENT_ID);
  const instrument = instruments.find(({ id }) => id === settings.instrumentId) ?? standard;
  // On a keyboard (US-204), what depends on strings shows the standard guitar.
  const keyboard = keyboards.find(({ id }) => id === settings.instrumentId);
  // The lessons are written for six strings in standard tuning: on a bass or another tuning
  // they show on the guitar, and say so (US-205, decision 93).
  const lessonInstrument =
    instrument && standard && !sameTuning(instrument, standard) ? standard : instrument;

  const set = (changes: UserSettings) => update((saved) => changeSettings(saved, changes));
  // Each change runs twice, on screen and on what is saved: the day is read once, before it.
  const answer = (type: string, correct: boolean) => {
    const today = localDay(new Date());
    update((saved) => recordAnswer(saved, type, correct, today));
  };
  const complete = (id: string) => {
    const today = localDay(new Date());
    update((saved) => completeLesson(saved, id, today));
  };

  const records = {
    bestBpm: progress.bestBpm ?? {},
    onGoodRound: (drill: string, bpm: number) => {
      const today = localDay(new Date());
      update((saved) => recordGoodRound(saved, drill, bpm, today));
    },
  };

  const library: SequenceLibrary = {
    saved: readSequences(progress),
    save: (name, steps) => {
      // Made once, outside the change, which runs twice.
      const id = crypto.randomUUID();
      update((saved) => saveSequence(saved, id, name, steps));
      return id;
    },
    replace: (id, steps) => update((saved) => replaceSequenceSteps(saved, id, steps)),
    rename: (id, name) => update((saved) => renameSequence(saved, id, name)),
    remove: (id) => update((saved) => deleteSequence(saved, id)),
  };

  // The notes of one area, or a round of a drill, do not go on playing in the other.
  useEffect(() => audio.stop(), [audio, area]);
  useEffect(() => audio.setVolume(volume), [audio, volume]);

  return (
    <div className={styles.page} data-theme={theme}>
      <div className={styles.bar}>
        <TwoWaySwitch
          label={t('notation.label')}
          left={{ value: 'letters', text: t('notation.letters') }}
          right={{ value: 'solfege', text: t('notation.solfege') }}
          value={notation}
          onChange={(notationStyle) => set({ notationStyle })}
        />
        <TwoWaySwitch
          label={t('theme.label')}
          left={{ value: 'measure', text: t('theme.measure') }}
          right={{ value: 'wood', text: t('theme.wood') }}
          value={theme}
          onChange={(value) => set({ theme: value })}
        />
      </div>
      <header className={styles.header}>
        <div className={styles.title}>
          <h1>{APP_NAME}</h1>
          <p>{t('app.tagline')}</p>
        </div>
        <ThemeArt theme={theme} />
      </header>
      {problem && (
        <p className={styles.notice} role="status">
          {t(`progress.${problem}`)}
        </p>
      )}
      <main>
        <StudyBar streak={progress.streak} score={progress.score?.total ?? 0} />
        <Tabs
          label={t('tabs.label')}
          value={area}
          onChange={setArea}
          tabs={[
            {
              id: 'explore',
              text: t('tabs.explore'),
              panel: keyboard ? (
                <KeyboardExplorer
                  instruments={instruments}
                  keyboards={keyboards}
                  keyboardId={keyboard.id}
                  onInstrumentChange={(instrumentId) => set({ instrumentId })}
                  notation={notation}
                  audio={audio}
                />
              ) : (
                <FretboardExplorer
                  keyboards={keyboards}
                  instruments={instruments}
                  voicings={voicings}
                  initialInstrumentId={instrument?.id ?? DEFAULT_INSTRUMENT_ID}
                  onInstrumentChange={(instrumentId) => set({ instrumentId })}
                  volume={volume}
                  onVolumeChange={(value) => set({ volume: value })}
                  notation={notation}
                  audio={audio}
                  library={library}
                  createScore={createScore}
                  theme={theme}
                />
              ),
            },
            {
              id: 'practice',
              text: t('tabs.practice'),
              panel: instrument && (
                <>
                  <PracticeView
                    exercises={practice}
                    onAnswer={answer}
                    {...records}
                    instrument={instrument}
                    notation={notation}
                    audio={audio}
                    microphone={microphone}
                    midi={props.midi}
                  />
                  <BackingTrack progressions={progressions} audio={audio} notation={notation} />
                  <TechniqueLibrary
                    techniques={techniques}
                    instrument={instrument}
                    createScore={createScore}
                    theme={theme}
                    audio={audio}
                  />
                  <StatsPanel
                    progress={progress}
                    today={localDay(new Date())}
                    notation={notation}
                  />
                </>
              ),
            },
            {
              id: 'lessons',
              text: t('tabs.lessons'),
              panel: instrument && lessonInstrument && (
                <LessonsView
                  curriculum={curriculum}
                  completed={new Set(progress.completedLessons)}
                  onComplete={complete}
                  onAnswer={answer}
                  {...records}
                  instrument={lessonInstrument}
                  standInFor={
                    keyboard?.name ??
                    (lessonInstrument === instrument ? undefined : instrument.name)
                  }
                  microphone={microphone}
                  midi={props.midi}
                  voicings={voicings}
                  notation={notation}
                  audio={audio}
                />
              ),
            },
            {
              id: 'read',
              text: t('tabs.read'),
              panel: instrument && (
                <ScoreFileView
                  files={files}
                  instrument={instrument}
                  createRenderer={createFileScore}
                  theme={theme}
                />
              ),
            },
            {
              id: 'tuner',
              text: t('tabs.tuner'),
              // Only while open: leaving the tab turns the microphone off (US-407).
              panel: instrument && area === 'tuner' && (
                <TunerPanel
                  microphone={microphone}
                  audio={audio}
                  instrument={instrument}
                  notation={notation}
                />
              ),
            },
          ]}
        />
        <MetronomePanel audio={audio} theme={theme} />
      </main>
      <ProgressFile progress={progress} files={files} onReplace={replace} />
      <footer className={styles.footer}>
        {t('app.status')} · {t('app.version', { version: APP_VERSION })}
      </footer>
    </div>
  );
}
