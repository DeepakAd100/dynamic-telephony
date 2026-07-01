import { useEffect, useMemo } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Node,
} from '@xyflow/react'
import { useStore } from '../store/useStore'
import { buildGraph, type StudioNodeData } from '../lib/graph'
import StudioNode from './StudioNode'
import GroupNode from './GroupNode'

const nodeTypes = { studio: StudioNode, group: GroupNode }

export default function FlowCanvas() {
  const selected = useStore((s) => s.selected)
  const config = useStore((s) => s.config)
  const selectNode = useStore((s) => s.selectNode)

  const graph = useMemo(() => buildGraph(selected ?? '', config), [selected, config])

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<StudioNodeData>>(graph.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges)

  // Re-derive nodes/edges whenever the working config changes.
  useEffect(() => {
    setNodes(graph.nodes)
    setEdges(graph.edges)
  }, [graph, setNodes, setEdges])

  if (!selected) {
    return <div className="empty">Select a provider to view its config graph</div>
  }

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={(_, n) => n.type === 'studio' && selectNode(n.id)}
      onPaneClick={() => selectNode(null)}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.18 }}
      proOptions={{ hideAttribution: true }}
      minZoom={0.2}
      maxZoom={1.6}
      nodesDraggable
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.5} color="#222a3a" />
      <Controls showInteractive={false} />
      <MiniMap
        pannable
        zoomable
        nodeColor={(n) => {
          const d = n.data as StudioNodeData
          if (d.kind === 'group') return 'rgba(255,255,255,0.04)'
          return (d.accent as string) ?? '#39425a'
        }}
        nodeStrokeColor={(n) => (n.data as StudioNodeData).accent as string ?? '#39425a'}
        maskColor="rgba(11,14,20,0.6)"
        style={{ background: '#11151f' }}
      />
    </ReactFlow>
  )
}
