export type AgentId = "pm" | "researcher" | "designer" | "engineer" | "qa";

export type Agent = {
  id: AgentId;
  name: string;
  responsibility: string;
  /** Centre of the agent's sphere on the 720 x 430 team map. */
  position: { x: number; y: number };
};

export const team: readonly Agent[] = [
  {
    id: "pm",
    name: "PM",
    responsibility: "Leads the team",
    position: { x: 360, y: 205 },
  },
  {
    id: "researcher",
    name: "Researcher",
    responsibility: "Users and market",
    position: { x: 124, y: 100 },
  },
  {
    id: "designer",
    name: "Designer",
    responsibility: "Flows and screens",
    position: { x: 596, y: 100 },
  },
  {
    id: "engineer",
    name: "Engineer",
    responsibility: "Code and its tests",
    position: { x: 124, y: 310 },
  },
  {
    id: "qa",
    name: "QA",
    responsibility: "Checks the result",
    position: { x: 596, y: 310 },
  },
];
