'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { GraphNode, GraphEdge } from '@/types';
import { RotateCcw, ZoomIn, ZoomOut, Network } from 'lucide-react';

interface SimNode extends GraphNode {
  x: number; y: number; vx: number; vy: number;
  radius: number; color: string; borderColor: string;
}

/* Warm, muted node colors — no neon greens, purples, or generic blues */
const NODE_COLORS: Record<string, { fill: string; border: string }> = {
  seller_material:   { fill: '#c2683a', border: '#d4794a' },  // accent copper
  ewc_code:          { fill: '#c9a84c', border: '#d4b85e' },  // warm gold
  chemical:          { fill: '#7a8fa8', border: '#8fa3ba' },   // steel blue-gray
  buyer_requirement: { fill: '#7a9e6e', border: '#8fb083' },   // muted sage
  industry:          { fill: '#a8776e', border: '#ba8a82' },   // dusty rose
  facility:          { fill: '#6d8a8a', border: '#7f9c9c' },   // teal-gray
};

export default function InteractiveGraphCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { knowledgeGraph } = useResourceStore();
  const [simNodes, setSimNodes] = useState<SimNode[]>([]);
  const [hoveredNode, setHoveredNode] = useState<SimNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [draggedNode, setDraggedNode] = useState<SimNode | null>(null);
  const animRef = useRef<number>(0);
  const nodesRef = useRef<SimNode[]>([]);

  useEffect(() => {
    if (!knowledgeGraph || !knowledgeGraph.nodes.length) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width, h = canvas.height;

    const newNodes: SimNode[] = knowledgeGraph.nodes.map((node, i) => {
      const angle = (i / knowledgeGraph.nodes.length) * Math.PI * 2;
      const radius = Math.min(w, h) * 0.3;
      const colors = NODE_COLORS[node.type] || { fill: '#6d6053', border: '#8a7d6f' };
      return {
        ...node,
        x: w / 2 + Math.cos(angle) * radius * (0.6 + Math.random() * 0.4),
        y: h / 2 + Math.sin(angle) * radius * (0.6 + Math.random() * 0.4),
        vx: 0, vy: 0,
        radius: node.type === 'ewc_code' ? 24 : node.type === 'chemical' ? 16 : 20,
        color: colors.fill, borderColor: colors.border,
      };
    });
    setSimNodes(newNodes);
    nodesRef.current = newNodes;
  }, [knowledgeGraph]);

  useEffect(() => {
    if (!knowledgeGraph || !simNodes.length) return;
    const edges = knowledgeGraph.edges;
    let running = true;

    const tick = () => {
      if (!running) return;
      const nodes = nodesRef.current;
      const canvas = canvasRef.current;
      if (!canvas || !nodes.length) return;
      const w = canvas.width, h = canvas.height;

      for (let i = 0; i < nodes.length; i++) {
        if (draggedNode && nodes[i].id === draggedNode.id) continue;
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = 2000 / (dist * dist);
          const fx = (dx / dist) * force, fy = (dy / dist) * force;
          nodes[i].vx += fx; nodes[i].vy += fy;
          nodes[j].vx -= fx; nodes[j].vy -= fy;
        }
        for (const edge of edges) {
          const source = nodes.find((n) => n.id === edge.source);
          const target = nodes.find((n) => n.id === edge.target);
          if (!source || !target) continue;
          const dx = target.x - source.x, dy = target.y - source.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = (dist - 120) * 0.005;
          const fx = (dx / dist) * force, fy = (dy / dist) * force;
          source.vx += fx; source.vy += fy;
          target.vx -= fx; target.vy -= fy;
        }
        nodes[i].vx += (w / 2 - nodes[i].x) * 0.0008;
        nodes[i].vy += (h / 2 - nodes[i].y) * 0.0008;
        nodes[i].vx *= 0.85; nodes[i].vy *= 0.85;
        nodes[i].x += nodes[i].vx; nodes[i].y += nodes[i].vy;
        nodes[i].x = Math.max(40, Math.min(w - 40, nodes[i].x));
        nodes[i].y = Math.max(40, Math.min(h - 40, nodes[i].y));
      }
      drawCanvas(nodes, edges);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => { running = false; cancelAnimationFrame(animRef.current); };
  }, [simNodes, knowledgeGraph, zoom, panOffset, hoveredNode, draggedNode]);

  const drawCanvas = useCallback((nodes: SimNode[], edges: GraphEdge[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;

    ctx.clearRect(0, 0, w, h);
    // Warm dark background
    const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.7);
    grad.addColorStop(0, '#1c1917');
    grad.addColorStop(1, '#141210');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom, zoom);

    // Edges
    for (const edge of edges) {
      const source = nodes.find((n) => n.id === edge.source);
      const target = nodes.find((n) => n.id === edge.target);
      if (!source || !target) continue;
      const isHovered = hoveredNode && (hoveredNode.id === source.id || hoveredNode.id === target.id);
      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isHovered ? 'rgba(194, 104, 58, 0.35)' : 'rgba(168, 153, 138, 0.06)';
      ctx.lineWidth = isHovered ? 1.5 : 0.8;
      ctx.stroke();
    }

    // Nodes
    for (const node of nodes) {
      const isHovered = hoveredNode?.id === node.id;
      const r = isHovered ? node.radius * 1.15 : node.radius;

      if (isHovered) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 10, 0, Math.PI * 2);
        const glow = ctx.createRadialGradient(node.x, node.y, r, node.x, node.y, r + 10);
        glow.addColorStop(0, node.color + '30');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fillStyle = node.color + (isHovered ? '99' : '25');
      ctx.fill();
      ctx.strokeStyle = node.borderColor + (isHovered ? 'cc' : '55');
      ctx.lineWidth = isHovered ? 2 : 1;
      ctx.stroke();

      ctx.font = `${isHovered ? 'bold ' : ''}${isHovered ? 11 : 9}px Inter, sans-serif`;
      ctx.fillStyle = isHovered ? '#f5f0eb' : '#a8998a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = node.label.length > 18 ? node.label.substring(0, 16) + '...' : node.label;
      ctx.fillText(label, node.x, node.y + r + 14, 80);
    }

    ctx.restore();

    // Tooltip
    if (hoveredNode) {
      const tx = hoveredNode.x * zoom + panOffset.x;
      const ty = hoveredNode.y * zoom + panOffset.y - hoveredNode.radius * zoom - 20;
      ctx.font = 'bold 12px Inter, sans-serif';
      const text = hoveredNode.label;
      const tw = ctx.measureText(text).width + 20;
      const th = 30;
      const rx = tx - tw / 2, ry = ty - th;
      ctx.fillStyle = '#231f1b';
      ctx.strokeStyle = 'rgba(168,153,138,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(rx, ry, tw, th, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5f0eb';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, tx, ry + th / 2);
    }
  }, [zoom, panOffset, hoveredNode]);

  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current, container = containerRef.current;
      if (!canvas || !container) return;
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const getMousePos = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left - panOffset.x) / zoom, y: (e.clientY - rect.top - panOffset.y) / zoom };
  };

  const findNodeAt = (x: number, y: number) => nodesRef.current.find((n) => Math.sqrt((n.x - x) ** 2 + (n.y - y) ** 2) < n.radius + 5);

  const handleMouseDown = (e: React.MouseEvent) => {
    const pos = getMousePos(e);
    const node = findNodeAt(pos.x, pos.y);
    if (node) setDraggedNode(node);
    else { setIsDragging(true); setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y }); }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const pos = getMousePos(e);
    if (draggedNode) {
      const node = nodesRef.current.find((n) => n.id === draggedNode.id);
      if (node) { node.x = pos.x; node.y = pos.y; node.vx = 0; node.vy = 0; }
      return;
    }
    if (isDragging) { setPanOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }); return; }
    const node = findNodeAt(pos.x, pos.y);
    setHoveredNode(node || null);
    if (canvasRef.current) canvasRef.current.style.cursor = node ? 'grab' : 'default';
  };

  const handleMouseUp = () => { setIsDragging(false); setDraggedNode(null); };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setZoom((z) => Math.max(0.3, Math.min(3, z * (e.deltaY > 0 ? 0.9 : 1.1))));
  };

  if (!knowledgeGraph || !knowledgeGraph.nodes.length) {
    return (
      <div className="card p-8 flex flex-col items-center justify-center gap-4 min-h-[400px]">
        <div className="w-14 h-14 rounded-xl flex items-center justify-center" style={{ background: 'rgba(168,153,138,0.04)' }}>
          <Network className="w-7 h-7" style={{ color: 'var(--text-muted)' }} />
        </div>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Knowledge graph is loading...</p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-subtle)' }}>
            <Network className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Industrial Ecology Knowledge Graph</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{knowledgeGraph.nodes.length} nodes • {knowledgeGraph.edges.length} edges</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setZoom((z) => Math.min(3, z * 1.2))} className="btn-ghost p-2"><ZoomIn className="w-4 h-4" /></button>
          <button onClick={() => setZoom((z) => Math.max(0.3, z * 0.8))} className="btn-ghost p-2"><ZoomOut className="w-4 h-4" /></button>
          <button onClick={() => { setZoom(1); setPanOffset({ x: 0, y: 0 }); }} className="btn-ghost p-2"><RotateCcw className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 px-4 py-2" style={{ background: 'rgba(168,153,138,0.02)', borderBottom: '1px solid var(--border-default)' }}>
        {Object.entries(NODE_COLORS).map(([type, colors]) => (
          <div key={type} className="flex items-center gap-1.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: colors.fill + '60', border: `1px solid ${colors.border}55` }} />
            <span>{type.replace(/_/g, ' ')}</span>
          </div>
        ))}
      </div>

      {/* Canvas */}
      <div ref={containerRef} className="relative w-full h-[520px]">
        <canvas ref={canvasRef} className="w-full h-full"
          onMouseDown={handleMouseDown} onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp} onWheel={handleWheel} />
      </div>
    </div>
  );
}
