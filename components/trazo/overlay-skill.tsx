"use client";

import Image from "next/image";

import { ArrowUpRight, GitHubLogo, X } from "@/components/trazo/icons";
import { CopyCooldownFill, CopyStatusIcon } from "@/components/trazo/install-command";
import { ArrowLeft, Sparkles, Terminal } from "@/components/trazo/overlay-icons";
import { overlayCardClass } from "@/components/trazo/overlay-layout";
import { IconAction, type SlotComponent } from "@/components/trazo/overlay-shared";
import { useTrazoActions } from "@/components/trazo/trazo-experience";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getMessages } from "@/config/i18n/messages";
import { illustrationSkill } from "@/config/site";
import { preloadCopySound } from "@/lib/sound";
import { useCopy } from "@/lib/use-copy";
import { useLocale } from "@/lib/use-locale";
import { cn } from "@/lib/utils";

const SKILL_EXAMPLES = [
  { id: "watering-can", name: "Watering can", className: "-rotate-12 group-hover/peek:-translate-y-1.5 group-hover/peek:-rotate-[15deg]" },
  { id: "snail", name: "Snail", className: "z-[1] -translate-y-0.5 rotate-3 group-hover/peek:-translate-y-2.5 group-hover/peek:rotate-0" },
  { id: "mushroom", name: "Mushroom", className: "-translate-y-1 -rotate-6 group-hover/peek:-translate-y-2 group-hover/peek:-rotate-12" },
  { id: "loop-arrow", name: "Loop arrow", className: "rotate-12 group-hover/peek:-translate-y-1.5 group-hover/peek:rotate-[15deg]" },
  { id: "butterfly", name: "Butterfly", className: "-translate-y-1.5 rotate-6 group-hover/peek:-translate-y-3 group-hover/peek:rotate-12" },
] as const;

function SkillCopyButton({
  value,
  copyState,
  idleLabel,
  copiedLabel,
  copyTooltip,
  copiedTooltip,
  copyFailedTooltip,
}: {
  value: string;
  copyState: ReturnType<typeof useCopy>;
  idleLabel: string;
  copiedLabel: string;
  copyTooltip: string;
  copiedTooltip: string;
  copyFailedTooltip: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onPointerEnter={preloadCopySound}
          onFocus={preloadCopySound}
          onClick={() => { if (!copyState.isCoolingDown) void copyState.copy(value); }}
          aria-disabled={copyState.isCoolingDown || undefined}
          aria-label={copyState.status === "copied" ? copiedLabel : idleLabel}
          className={cn(
            "relative inline-flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-[9px] text-muted-foreground outline-none micro-transition focus-visible:ring-2 focus-visible:ring-ring",
            copyState.isCoolingDown
              ? "cursor-default bg-background/80 text-foreground"
              : "hover:bg-background/80 hover:text-foreground active:scale-[0.94]",
          )}
        >
          <CopyCooldownFill active={copyState.isCoolingDown} triggerKey={copyState.copySeq} />
          <CopyStatusIcon status={copyState.status} triggerKey={copyState.copySeq} copiedClassName="text-background" className="z-10" />
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <p>{copyState.status === "copied" ? copiedTooltip : copyState.status === "error" ? copyFailedTooltip : copyTooltip}</p>
      </TooltipContent>
    </Tooltip>
  );
}

export function AgentSkillView({
  Title,
  Description,
  isMobile,
}: {
  Title: SlotComponent;
  Description: SlotComponent;
  isMobile: boolean;
}) {
  const { backToGrid, setOverlayOpen } = useTrazoActions();
  const messages = getMessages(useLocale());
  const t = messages.skill;
  const detailCopy = messages.detail;
  const installCopy = useCopy({ sound: true });
  const promptCopy = useCopy({ sound: true });

  const [commandPrefix, skillFlag] = illustrationSkill.command.split(" --skill ");
  const examplePromptText = t.examplePromptText || illustrationSkill.prompt;
  const skillMention = `$${illustrationSkill.name}`;
  const mentionIndex = examplePromptText.indexOf(skillMention);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative z-0 flex shrink-0 items-center gap-1 px-1.5 pb-1.5 pt-0.5 max-[400px]:items-start sm:px-2">
        <IconAction label={detailCopy.backToLibrary} onClick={backToGrid}>
          <ArrowLeft className="size-4" />
        </IconAction>
        <div className="flex min-w-0 flex-1 items-center gap-2 px-1 max-[400px]:flex-wrap max-[400px]:gap-y-0">
          <Title className="min-w-0 truncate text-base font-semibold tracking-tight text-foreground max-[400px]:w-full">
            {t.title}
          </Title>
          <div
            aria-label={t.exampleStickersAriaLabel}
            role="group"
            className="group/peek relative -my-2.5 ml-auto flex shrink-0 translate-y-[12px] items-end -space-x-3.5 pr-0.5 max-[400px]:my-0 max-[400px]:translate-y-2 sm:translate-y-[14px] sm:-space-x-3"
          >
            {SKILL_EXAMPLES.map(({ id, name, className }) => (
              <Image
                key={id}
                src={`/agent-skills/${id}.svg`}
                alt={t.exampleNames[id] ?? name}
                width={42}
                height={42}
                loading="eager"
                className={cn(
                  "size-[34px] shrink-0 select-none drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.08)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none sm:size-[42px]",
                  className,
                )}
              />
            ))}
          </div>
        </div>
        <IconAction label={detailCopy.close} onClick={() => setOverlayOpen(false)}>
          <X className="size-3.5" />
        </IconAction>
      </div>

      <div className={cn(overlayCardClass, "relative z-10")} data-vaul-no-drag="">
        <Description className="text-sm leading-relaxed text-muted-foreground">{t.description}</Description>

        <div className="rounded-2xl bg-muted/65 p-1 ring-1 ring-inset ring-foreground/[0.08]">
          <div className="flex items-center justify-between gap-2 px-1 pb-1 pt-0.5">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-[9px] bg-background px-2 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-inset ring-foreground/[0.08]">
              <Terminal className="size-3.5 shrink-0 text-foreground/80" />
              <span>Skills.sh</span>
            </span>
            <SkillCopyButton
              value={illustrationSkill.command}
              copyState={installCopy}
              idleLabel={t.copyInstallIdle}
              copiedLabel={t.copyInstallCopied}
              copyTooltip={detailCopy.copyTooltip}
              copiedTooltip={detailCopy.copiedTooltip}
              copyFailedTooltip={detailCopy.copyFailedTooltip}
            />
          </div>
          <div className="overflow-hidden rounded-[12px] bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-inset ring-foreground/[0.07]">
            <pre data-vaul-no-drag="" className="palette-scroll overflow-x-auto whitespace-pre-wrap px-3.5 py-3 font-mono text-[12px] leading-[1.65] text-foreground/90 sm:px-4 sm:py-3.5 sm:text-[12.5px]">
              <code>
                <span aria-hidden="true" className="select-none pr-2 text-muted-foreground">$</span>
                {skillFlag ? (
                  <>{commandPrefix} <span className="whitespace-nowrap">--skill {skillFlag}</span></>
                ) : illustrationSkill.command}
              </code>
            </pre>
          </div>
        </div>

        <div className="rounded-2xl bg-muted/65 p-1 ring-1 ring-inset ring-foreground/[0.08]">
          <div className="flex items-center justify-between gap-2 px-1 pb-1 pt-0.5">
            <span className="inline-flex h-7 items-center gap-1.5 px-2 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 shrink-0 text-muted-foreground/85" />
              <span>{t.examplePromptLabel}</span>
            </span>
            <SkillCopyButton
              value={examplePromptText}
              copyState={promptCopy}
              idleLabel={t.copyPromptIdle}
              copiedLabel={t.copyPromptCopied}
              copyTooltip={detailCopy.copyTooltip}
              copiedTooltip={detailCopy.copiedTooltip}
              copyFailedTooltip={detailCopy.copyFailedTooltip}
            />
          </div>
          <div className="overflow-hidden rounded-[12px] bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-inset ring-foreground/[0.07]">
            <p data-vaul-no-drag="" className="px-3.5 py-3 text-[13px] leading-[1.6] text-foreground/90 sm:px-4 sm:py-3.5">
              {mentionIndex !== -1 ? (
                <>
                  {examplePromptText.slice(0, mentionIndex)}
                  <code className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[12px] text-foreground">{skillMention}</code>
                  {examplePromptText.slice(mentionIndex + skillMention.length)}
                </>
              ) : examplePromptText}
            </p>
          </div>
        </div>
      </div>

      <div className={cn("flex shrink-0 items-center justify-between gap-3 text-muted-foreground", isMobile ? "px-1 pt-1 text-xs" : "px-3 pb-1 pt-2 text-[11px]")}>
        <span className="truncate font-mono">skills/{illustrationSkill.name}</span>
        <a
          href={illustrationSkill.source}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "group/gh inline-flex shrink-0 items-center gap-1.5 rounded-lg font-medium text-foreground/80 outline-none micro-transition hover:bg-background/85 hover:text-foreground active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring",
            isMobile ? "h-9 px-2" : "-my-1 h-7 px-2",
          )}
        >
          <GitHubLogo className="size-3.5 shrink-0" />
          <span>{t.viewOnGithub}</span>
          <ArrowUpRight className="size-3 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/gh:-translate-y-0.5 group-hover/gh:translate-x-0.5 motion-reduce:transition-none" />
          <span className="sr-only">{messages.hero.opensInNewTab}</span>
        </a>
      </div>
    </div>
  );
}
