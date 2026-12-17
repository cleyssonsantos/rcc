import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CourseId } from '../../config';
import { computeSequence, computeSkipped, isSkipAttempt, type Block } from '../../lib/blocks';
import { analyzeBranches, COURSE_BRANCHES, toggleBranch, type AnchorSet } from '../../lib/branches';
import { Answer, BranchSelector, CopyableLine, Group, Note, ScriptLinks } from './blocks';
import { ZOOM_CLASS, type Zoom } from './zoom';

export interface RendererState {
  done: number;
  total: number;
  clicked: ReadonlySet<string>;
  /** caminhos escolhidos nas ramificações (ex.: resultado: ['aprovado']) */
  branches: Readonly<Record<string, readonly string[]>>;
}

interface Props {
  blocks: Block[];
  course: CourseId;
  zoom?: Zoom;
  onSkipWarning?: () => void;
  onStateChange?: (state: RendererState) => void;
}

const NONE: readonly string[] = [];

export function ContentRenderer({ blocks, course, zoom = 0, onSkipWarning, onStateChange }: Props) {
  const { branchByGroup, anchorMap } = useMemo(() => analyzeBranches(blocks, COURSE_BRANCHES[course]), [blocks, course]);

  const [branchSel, setBranchSel] = useState<Record<string, string[]>>({});
  const [clicked, setClicked] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    setBranchSel({});
    setClicked(new Set());
  }, [blocks]);

  const isGroupActive = useCallback(
    (groupId: string) => {
      const info = branchByGroup.get(groupId);
      if (!info) return true;
      return (branchSel[info.setId] ?? NONE).includes(info.optionKey);
    },
    [branchByGroup, branchSel],
  );

  const sequence = useMemo(() => computeSequence(blocks, isGroupActive, (id) => branchByGroup.has(id)), [blocks, isGroupActive, branchByGroup]);
  const skipped = useMemo(() => computeSkipped(sequence, clicked), [sequence, clicked]);

  // Callback estável: lê o estado atual por refs, assim as linhas memorizadas não re-renderizam.
  const live = useRef({ sequence, clicked, onSkipWarning });
  live.current = { sequence, clicked, onSkipWarning };
  const handleInteract = useCallback((id: string) => {
    const { sequence: seq, clicked: cur, onSkipWarning: warn } = live.current;
    if (isSkipAttempt(seq, cur, id)) warn?.();
    if (!cur.has(id)) setClicked((prev) => new Set(prev).add(id));
  }, []);

  const handleBranchSelect = useCallback((set: AnchorSet, val: string) => {
    setBranchSel((prev) => ({ ...prev, [set.id]: toggleBranch(set.type, prev[set.id], val) }));
  }, []);

  useEffect(() => {
    if (!onStateChange) return;
    let done = 0;
    for (const id of sequence) if (clicked.has(id)) done++;
    onStateChange({ done, total: sequence.length, clicked, branches: branchSel });
  }, [sequence, clicked, branchSel, onStateChange]);

  const zoomClass = ZOOM_CLASS[zoom];

  const render = (block: Block): ReactNode => {
    switch (block.tag) {
      case 'title':
      case 'line':
        return <CopyableLine key={block.id} block={block} clicked={clicked.has(block.id)} skipped={skipped.has(block.id)} zoomClass={zoomClass} onInteract={handleInteract} />;
      case 'note':
        return <Note key={block.id} text={block.text} />;
      case 'answer':
        return <Answer key={block.id} text={block.text} zoomClass={zoomClass} />;
      case 'links':
        return <ScriptLinks key={block.id} links={block.links ?? []} />;
      case 'br':
        return <div key={block.id} className="h-3" />;
      case 'group': {
        const branchInfo = branchByGroup.get(block.id);
        const anchor = anchorMap.get(block.id);
        const dimmed = !!branchInfo && !isGroupActive(block.id);
        return (
          <Fragment key={block.id}>
            {anchor && <BranchSelector set={anchor} selected={branchSel[anchor.id] ?? NONE} onSelect={handleBranchSelect} />}
            <Group block={block} dimmed={dimmed}>
              {block.children?.map(render)}
            </Group>
          </Fragment>
        );
      }
      default:
        return null;
    }
  };

  return <div className="w-full">{blocks.map(render)}</div>;
}
