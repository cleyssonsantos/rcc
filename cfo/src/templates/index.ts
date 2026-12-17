// Modelos de MP (BBCode) — antes ficavam em outro repositório, agora são do projeto.
import approvalTemplate from './mp-aprovacao.txt?raw';
import reprovalTemplate from './mp-reprovacao.txt?raw';
import unsatisfactoryTemplate from './mp-atividade-insatisfatoria.txt?raw';

export const MP_SUBJECT_APPROVAL = '[CFO] Aprovação na Atividade';
export const MP_SUBJECT_REPROVAL = '[CFO] Reprovação na Atividade';

/** MP da Ferramenta de Correção (aprovação/reprovação) com os motivos. */
export function activityResultMessage(approved: boolean, motives: string): string {
  return (approved ? approvalTemplate : reprovalTemplate).replace('{MOTIVOS}', motives);
}

/** MP enviada pelo Formulário para quem não enviou a atividade de ADM. */
export const unsatisfactoryActivityMessage = () => unsatisfactoryTemplate;

/** Postagem do resultado da atividade no tópico de registro. */
export function forumActivityReport(p: { professor: string; student: string; approved: boolean; motive: string; bbcode: string }): string {
  return `[font=Poppins][center][color=#528c16][b]RESULTADO DA ATIVIDADE[/b][/color][/center]

[color=#528c16][b]Professor(a):[/b][/color] ${p.professor}
[color=#528c16][b]Aluno(a):[/b][/color] ${p.student}
[color=#528c16][b]Veredito:[/b][/color] ${p.approved ? 'Aprovado' : 'Reprovado'}
[color=#528c16][b]Motivo(s):[/b][/color] ${p.motive}
[color=#528c16][b]Spoiler:[/b][/color]
[spoiler="Atividade"]${p.bbcode}[/spoiler][/font]`;
}
