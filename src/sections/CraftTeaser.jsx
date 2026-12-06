import React from 'react';

import Block from '../layout/Block';

const TOOLS = [
  { key: 'javascript', label: 'JavaScript', runeWord: 'LOGIC', etched: 'JavaScript', glow: '#f7df1e', glyph: 'ᚲ' },
  { key: 'react', label: 'React', runeWord: 'FORM', etched: 'React', glow: '#4cc3ff', glyph: 'ᚱ' },
  { key: 'router', label: 'React Router', runeWord: 'PATH', etched: 'React Router', glow: '#35f3b3', glyph: 'ᛉ' },
  { key: 'scss', label: 'SCSS Architecture', runeWord: 'WEAVE', etched: 'SCSS', glow: '#b48cff', glyph: 'ᚨ' },
  { key: 'vite', label: 'Vite', runeWord: 'FORGE', etched: 'Vite', glow: '#a78bfa', glyph: 'ᛏ' },
  { key: 'node', label: 'Node.js', runeWord: 'CORE', etched: 'Node.js', glow: '#7cff9b', glyph: 'ᚠ' },
  { key: 'express', label: 'Express REST API', runeWord: 'GATE', etched: 'Express', glow: '#ff7a5c', glyph: 'ᚦ' },
  { key: 'postgres', label: 'PostgreSQL', runeWord: 'VAULT', etched: 'PostgreSQL', glow: '#639cff', glyph: 'ᛞ' },
  { key: 'auth', label: 'Session-based Authentication', runeWord: 'WARD', etched: 'Authentication', glow: '#6be5ff', glyph: 'ᛇ' },
  { key: 'images', label: 'Responsive Images', runeWord: 'LENS', etched: 'Images', glow: '#ffd45a', glyph: 'ᛟ' },
  { key: 'cloudflare', label: 'Cloudflare Pages and R2', runeWord: 'REACH', etched: 'Cloudflare', glow: '#ff9e42', glyph: 'ᛋ' },
  { key: 'git', label: 'Git and GitHub', runeWord: 'BIND', etched: 'Git + GitHub', glow: '#ff60c8', glyph: 'ᛒ' },
];

export default function CraftTeaser() {

  return(
    <Block title="Behind the Code" subtitle="The technologies that power Cryptid Quest">
   
      <div className="craft-teaser">
        
        <p className="craft-teaser__dev-note dev-note">
          <small>Cryptid Quest is a full-stack web application built with a focus on reusable components, responsive design, persistent data and maintainable architecture</small>
        </p>
        <ul className="craft-teaser__grid">
          {TOOLS.map(t => (
            <li
              key={t.key}
              className="craft-teaser__item"
              style={{'--glow': t.glow}}
              aria-label={t.label}
              title={t.label}
            >
              <div className="craft-teaser__sigil" aria-hidden="true">
                <span className="craft-teaser__glyph">{t.glyph}</span>
                <span className="craft-teaser__rune-word">{t.runeWord}</span>
              </div>

              <div className="craft-teaser__etch" aria-hidden="true">
                {t.etched}
              </div>
            </li>
          ))}
        </ul>
      </div>

    </Block>
  );
}