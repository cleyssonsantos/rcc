import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { LessonId } from '../../config';
import { computeSequence, computeSkipped, groupNodes, isSkipAttempt, type Block, type RenderNode } from '../../lib/blocks';
import { analyzeBranches, LESSON_BRANCHES, type AnchorSet } from '../../lib/branches';
import { convertBBCodeToHtml, stripTags } from '../../lib/bbcode';
import { PrivateMessageBlock } from './PrivateMessageBlock';
import { Answer, Attention, BranchSelector, Callout, CopyableLine, Examples, ListItem, ManualSubtitle, ManualTitle, Paragraph, Spoiler } from './blocks';
import { ZOOM_CLASS, type Zoom } from './zoom';

export interface RendererState {
  done: number;
  total: number;
  clicked: ReadonlySet<string>;
}

interface Props {
  blocks: Block[];
  username: string | undefined;
  zoom?: Zoom;
  lessonId?: LessonId;
  onSkipWarning?: () => void;
  onStateChange?: (state: RendererState) => void;
}

export function ContentRenderer({ blocks, username, zoom = 0, lessonId, onSkipWarning, onStateChange }: Props) {
  const nodes = useMemo(() => groupNodes(blocks), [blocks]);
  const branchConfig = lessonId ? LESSON_BRANCHES[lessonId] : undefined;
  const { branchByGroup, anchorMap } = useMemo(() => analyzeBranches(blocks, branchConfig), [blocks, branchConfig]);

  const [branchSel, setBranchSel] = useState<Record<string, string | undefined>>({});
  const [clicked, setClicked] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    setBranchSel({});
    setClicked(new Set());
  }, [blocks]);

  const isGroupActive = useCallback(
    (groupId: string) => {
      const info = branchByGroup.get(groupId);
      if (!info) return true;
      return branchSel[info.setId] === info.optionKey;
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
    setBranchSel((prev) => ({ ...prev, [set.id]: prev[set.id] === val ? undefined : val }));
  }, []);

  useEffect(() => {
    if (!onStateChange) return;
    let done = 0;
    for (const id of sequence) if (clicked.has(id)) done++;
    onStateChange({ done, total: sequence.length, clicked });
  }, [sequence, clicked, onStateChange]);

  const zoomClass = ZOOM_CLASS[zoom];
  const html = useCallback((text: string) => (text ? convertBBCodeToHtml(text.replace(/{USERNAME}/g, username || 'Aluno')) : text), [username]);

  const render = (node: RenderNode): ReactNode => {
    // Block.tag é string, então os grupos são identificados pelos campos próprios.
    if ('question' in node) {
      const q = node.question;
      return (
        <CopyableLine
          key={node.id}
          block={q}
          html={html(q.content)}
          answerHtml={html(node.answer.content)}
          clicked={clicked.has(q.id)}
          skipped={skipped.has(q.id)}
          zoomClass={zoomClass}
          onInteract={handleInteract}
        />
      );
    }
    if ('items' in node) return <Examples key={node.id} items={node.items.map((i) => html(i.content))} zoomClass={zoomClass} />;
    const block = node;
    switch (block.tag) {
      case 'title':
      case 'line':
      case 'p':
        return (
          <CopyableLine key={block.id} block={block} html={html(block.content)} clicked={clicked.has(block.id)} skipped={skipped.has(block.id)} zoomClass={zoomClass} onInteract={handleInteract} />
        );
      case 'mp':
        return <PrivateMessageBlock key={block.id} block={block} sent={clicked.has(block.id)} onSent={handleInteract} />;
      case 'att':
        return <Attention key={block.id} html={html(block.content)} />;
      case 'rep':
        return <Answer key={block.id} html={html(block.content)} zoomClass={zoomClass} />;
      case 'mt':
        return <ManualTitle key={block.id} id={block.id} html={html(block.content)} />;
      case 'mst':
        return <ManualSubtitle key={block.id} id={block.id} html={html(block.content)} />;
      case 'mtxt':
        return <Paragraph key={block.id} html={html(block.content)} zoomClass={zoomClass} />;
      case 'minfo':
        return <Callout key={block.id} tone="info" title="Nota Didática" html={html(block.content)} zoomClass={zoomClass} />;
      case 'malert':
        return <Callout key={block.id} tone="alert" title="Ponto de Atenção" html={html(block.content)} zoomClass={zoomClass} />;
      case 'att1':
        return <Callout key={block.id} tone="alert" html={html(block.content)} zoomClass={zoomClass} />;
      case 'mlist':
        return <ListItem key={block.id} kind="check" html={html(block.content)} zoomClass={zoomClass} />;
      case 'mpoin':
        return <ListItem key={block.id} kind="dot" html={html(block.content)} zoomClass={zoomClass} />;
      case 'mpoin2':
        return <ListItem key={block.id} kind="plain" html={html(block.content)} zoomClass={zoomClass} />;
      case 'mbr':
        return <div key={block.id} className="h-6" />;
      case 'br':
        return <div key={block.id} className="h-3" />;
      case 's1':
      case 's3': {
        const branchInfo = branchByGroup.get(block.id);
        const anchor = anchorMap.get(block.id);
        const dimmed = !!branchInfo && !isGroupActive(block.id);
        return (
          <Fragment key={block.id}>
            {anchor && <BranchSelector set={anchor} selected={branchSel[anchor.id]} onSelect={handleBranchSelect} />}
            <Spoiler block={block} dimmed={dimmed}>
              {(block.children as RenderNode[] | undefined)?.map(render)}
            </Spoiler>
          </Fragment>
        );
      }
      default:
        return null;
    }
  };

  return <div className="w-full">{nodes.map(render)}</div>;
}

/** Títulos do roteiro (para o sumário lateral). */
export function collectTitles(blocks: Block[], tags: string[] = ['title']): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  const walk = (nodes: Block[] | undefined) =>
    nodes?.forEach((n) => {
      if (n.type === 'leaf' && tags.includes(n.tag)) {
        const text = stripTags(convertBBCodeToHtml(n.content)).replace(/\s+/g, ' ').trim();
        if (text) out.push({ id: n.id, text });
      }
      walk(n.children);
    });
  walk(blocks);
  return out;
}
