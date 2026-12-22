"use client";

import "@xyflow/react/dist/base.css";
import {
  type Edge,
  Handle,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
  useReactFlow,
  useViewportStore,
} from "@xyflow/react";
import { useEffect } from "react";
import { type Agent, team } from "@/lib/team";

const map = { width: 720, height: 430 };
const nodeWidth = 150;
const fitOptions = { padding: 0 };

type AgentNode = Node<{ agent: Agent }, "agent">;
type OrbitNode = Node<Record<string, never>, "orbits">;

const sphereRadius = (agent: Agent) => (agent.id === "pm" ? 54 : 34);

function AgentSphere({ data: { agent } }: NodeProps<AgentNode>) {
  const lead = agent.id === "pm";
  const size = sphereRadius(agent) * 2;
  return (
    <div className="flex flex-col items-center text-center">
      <div
        className={`relative rounded-full border border-[#3a6a80] bg-[radial-gradient(circle_at_38%_30%,#5d8294_0%,#1d3d4d_50%,#091a25_100%)] ${lead ? "outline-1 outline-[#3a6a80] outline-offset-[10px] outline-dashed" : ""}`}
        style={{ width: size, height: size }}
      >
        {/* Both ends of a line meet in the middle of the sphere. */}
        <Handle
          type={lead ? "source" : "target"}
          position={Position.Top}
          isConnectable={false}
          className="invisible top-1/2! left-1/2!"
        />
      </div>
      <span
        className={`font-display font-semibold text-[15px] ${lead ? "mt-4" : "mt-2"}`}
      >
        {agent.name}
      </span>
      <span className="text-[13px] text-soft">{agent.responsibility}</span>
    </div>
  );
}

function Orbits() {
  return (
    <svg
      width={map.width}
      height={map.height}
      viewBox={`0 0 ${map.width} ${map.height}`}
      fill="none"
      stroke="#1f4051"
      aria-hidden="true"
    >
      <ellipse cx="360" cy="205" rx="330" ry="150" stroke="#2b5468" />
      <ellipse cx="360" cy="205" rx="236" ry="124" />
      <ellipse cx="360" cy="205" rx="142" ry="62" />
    </svg>
  );
}

const nodeTypes = { agent: AgentSphere, orbits: Orbits };

const nodes: (AgentNode | OrbitNode)[] = [
  {
    id: "orbits",
    type: "orbits",
    position: { x: 0, y: 0 },
    data: {},
    zIndex: -1,
    ...map,
  },
  ...team.map(
    (agent): AgentNode => ({
      id: agent.id,
      type: "agent",
      position: {
        x: agent.position.x - nodeWidth / 2,
        y: agent.position.y - sphereRadius(agent),
      },
      width: nodeWidth,
      data: { agent },
    }),
  ),
];

const edges: Edge[] = team
  .filter((agent) => agent.id !== "pm")
  .map((agent) => ({
    id: `pm-${agent.id}`,
    source: "pm",
    target: agent.id,
    type: "straight",
    style: { stroke: "#2b5468", strokeWidth: 1.5 },
  }));

/** React Flow fits the map once, so fit it again when the window is resized. */
function FitToWidth() {
  const width = useViewportStore((state) => state.width);
  const { fitView } = useReactFlow();
  useEffect(() => {
    if (width > 0) void fitView(fitOptions);
  }, [width, fitView]);
  return null;
}

export function TeamMap() {
  return (
    <section aria-labelledby="map-title" className="flex min-w-0 flex-col">
      <h2 id="map-title" className="font-display font-semibold text-lg">
        Team map
      </h2>
      <div className="mx-auto aspect-[720/430] w-full max-w-[720px]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={fitOptions}
          minZoom={0.3}
          maxZoom={1}
          nodesDraggable={false}
          nodesConnectable={false}
          nodesFocusable={false}
          edgesFocusable={false}
          elementsSelectable={false}
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
        >
          <FitToWidth />
        </ReactFlow>
      </div>
    </section>
  );
}
