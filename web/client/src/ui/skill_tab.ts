import { BRANCHES, FighterStats, type HeroAction, type HeroProfile, MAX_LEVEL, RESET_COST, SKILLS } from "@bumstars/shared";
import { el } from "./dom.ts";

const ROWS = 4;
const placeOf = (skill: string) => ({ x: 50 + SKILLS[skill].column * 25, y: 20 + (SKILLS[skill].row * 74) / (ROWS - 1) });

/** The skill tree: one point for each level, three branches to choose from. */
export class SkillTab {
  constructor(private readonly hero: () => HeroProfile, private readonly act: (action: HeroAction) => void) {}

  build(): HTMLElement[] {
    const hero = this.hero(), points = hero.skillPoints;
    return [el(".wide", {}, el(".panel.row", { style: { padding: "10px 18px" } }, el("h2", {}, points === 1 ? "1 skill point" : `${points} skill points`), el("span.dim", { style: { flex: "1" } }, hero.level < MAX_LEVEL ? "You get one for each level." : "You reached the highest level."),
      el("button.small", { disabled: hero.scrap < RESET_COST || hero.skills.spent() === 0, onclick: () => this.act({ type: "resetSkills" }) }, `Start over (${RESET_COST} scrap)`)),
    el(".panel.trees", {}, ...BRANCHES.map((branch) => el(".tree", { style: { "--branch": branch.color } }, this.lines(branch.id, branch.color), el("h3", {}, branch.name), ...Object.keys(SKILLS).filter((id) => SKILLS[id].branch === branch.id).map((id) => this.skill(hero, id))))))];
  }

  private lines(branch: string, color: string): Node {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.innerHTML = Object.keys(SKILLS).filter((id) => SKILLS[id].branch === branch && SKILLS[id].after).map((id) => {
      const from = placeOf(SKILLS[id].after!), to = placeOf(id), known = this.hero().skills.rank(SKILLS[id].after!) > 0;
      return `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="${color}" stroke-width="5" vector-effect="non-scaling-stroke" opacity="${known ? 1 : 0.35}"/>`;
    }).join("");
    return svg;
  }

  private skill(hero: HeroProfile, id: string): HTMLElement {
    const skill = SKILLS[id], rank = hero.skills.rank(id), { x, y } = placeOf(id), can = hero.skillPoints > 0 && hero.skills.canGrow(id);
    const about = skill.note ?? Object.entries(skill.stats).map(([stat, amount]) => FighterStats.describe(stat, amount)).join(", ");
    return el(`button.skill${rank > 0 ? ".known" : can ? ".open" : ""}` as "button.skill", { disabled: !can && rank === 0, onclick: () => { if (can) this.act({ type: "learn", skill: id }); }, style: { left: `${x}%`, top: `${y}%` } }, `${skill.name} ${rank}/${skill.ranks}`, el("span", {}, about));
  }
}
