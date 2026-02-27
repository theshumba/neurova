import React, { useEffect, useState } from 'react';
import { getOrCreateProfile, updateProfile, updateSettings, toggleWorkMode, exportAllData, deleteAllData } from '@/storage/operations';
import { AI_TOOLS } from '@/utils/ai-tools';
import type { UserProfile, CustomAiTool } from '@/storage/db';

export function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [nudgeFreq, setNudgeFreq] = useState<'less' | 'default' | 'more'>('default');
  const [workMode, setWorkMode] = useState(false);
  const [customTools, setCustomTools] = useState<CustomAiTool[]>([]);
  const [newToolName, setNewToolName] = useState('');
  const [newToolUrl, setNewToolUrl] = useState('');
  const [saved, setSaved] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    async function load() {
      const p = await getOrCreateProfile();
      setProfile(p);
      setDisplayName(p.displayName);
      setNudgeFreq(p.settings.nudgeFrequency);
      setWorkMode(p.settings.workModeEnabled);
      setCustomTools(p.settings.customAiTools);
    }
    load();
  }, []);

  const save = async () => {
    await updateProfile({ displayName });
    await updateSettings({ nudgeFrequency: nudgeFreq, customAiTools: customTools });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleWorkModeToggle = async () => {
    const newState = !workMode;
    setWorkMode(newState);
    await toggleWorkMode(newState);
  };

  const addCustomTool = () => {
    if (!newToolName.trim() || !newToolUrl.trim()) return;
    setCustomTools(prev => [...prev, { name: newToolName.trim(), urlPattern: newToolUrl.trim(), enabled: true }]);
    setNewToolName('');
    setNewToolUrl('');
  };

  const removeCustomTool = (index: number) => {
    setCustomTools(prev => prev.filter((_, i) => i !== index));
  };

  const handleExport = async () => {
    const data = await exportAllData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neurova-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async () => {
    await deleteAllData();
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-display font-bold text-[#E8E2D6]">Settings</h1>
        <p className="text-sm text-[#E8E2D6]/50 mt-1">Customise your Neurova experience</p>
      </div>

      {/* Display Name */}
      <Section title="Profile">
        <label className="block text-sm text-[#E8E2D6]/60 mb-1">Display Name</label>
        <input
          type="text"
          value={displayName}
          onChange={e => setDisplayName(e.target.value)}
          placeholder="Enter your name"
          className="w-full bg-[#0B0B09] border border-[#2A2620] rounded-lg px-4 py-2.5 text-sm text-[#E8E2D6] placeholder-[#E8E2D6]/20 focus:border-[#C4956A] focus:outline-none transition"
        />
      </Section>

      {/* Nudge Frequency */}
      <Section title="Nudge Frequency">
        <p className="text-xs text-[#E8E2D6]/40 mb-3">How often should Neurova prompt you for challenges?</p>
        <div className="flex gap-2">
          {(['less', 'default', 'more'] as const).map(freq => (
            <button
              key={freq}
              onClick={() => setNudgeFreq(freq)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                nudgeFreq === freq
                  ? 'bg-[#C4956A] text-[#0B0B09]'
                  : 'bg-[#0B0B09] border border-[#2A2620] text-[#E8E2D6]/50 hover:text-[#E8E2D6]'
              }`}
            >
              {freq === 'less' ? 'Less' : freq === 'default' ? 'Default' : 'More'}
            </button>
          ))}
        </div>
      </Section>

      {/* Work Mode */}
      <Section title="Work Mode">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-[#E8E2D6]/70">Suppress all nudges</p>
            <p className="text-xs text-[#E8E2D6]/30 mt-0.5">Usage is still tracked in analytics</p>
          </div>
          <button
            onClick={handleWorkModeToggle}
            className={`relative w-12 h-6 rounded-full transition-colors ${workMode ? 'bg-[#C4956A]' : 'bg-[#2A2620]'}`}
          >
            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-[#E8E2D6] transition-transform ${workMode ? 'translate-x-6' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </Section>

      {/* AI Tool Registry */}
      <Section title="AI Tool Registry">
        <p className="text-xs text-[#E8E2D6]/40 mb-3">Default tracked AI tools:</p>
        <div className="space-y-1 mb-4">
          {AI_TOOLS.map(tool => (
            <div key={tool.name} className="flex items-center gap-2 py-1 text-sm text-[#E8E2D6]/60">
              <span>{tool.icon}</span>
              <span>{tool.name}</span>
              <span className="text-xs text-[#E8E2D6]/20 ml-auto">{tool.urlPatterns.join(', ')}</span>
            </div>
          ))}
        </div>

        {customTools.length > 0 && (
          <>
            <p className="text-xs text-[#E8E2D6]/40 mb-2 mt-4">Custom tools:</p>
            <div className="space-y-1 mb-4">
              {customTools.map((tool, i) => (
                <div key={i} className="flex items-center gap-2 py-1 text-sm">
                  <span className="text-[#E8E2D6]/60">{tool.name}</span>
                  <span className="text-xs text-[#E8E2D6]/20 ml-auto">{tool.urlPattern}</span>
                  <button onClick={() => removeCustomTool(i)} className="text-xs text-[#B87070] hover:underline">Remove</button>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={newToolName}
            onChange={e => setNewToolName(e.target.value)}
            placeholder="Tool name"
            className="flex-1 bg-[#0B0B09] border border-[#2A2620] rounded-lg px-3 py-2 text-sm text-[#E8E2D6] placeholder-[#E8E2D6]/20 focus:border-[#C4956A] focus:outline-none"
          />
          <input
            type="text"
            value={newToolUrl}
            onChange={e => setNewToolUrl(e.target.value)}
            placeholder="URL pattern (e.g. example.com)"
            className="flex-1 bg-[#0B0B09] border border-[#2A2620] rounded-lg px-3 py-2 text-sm text-[#E8E2D6] placeholder-[#E8E2D6]/20 focus:border-[#C4956A] focus:outline-none"
          />
          <button
            onClick={addCustomTool}
            className="px-4 py-2 rounded-lg bg-[#2A2620] text-[#E8E2D6]/70 text-sm hover:bg-[#C4956A] hover:text-[#0B0B09] transition"
          >
            Add
          </button>
        </div>
      </Section>

      {/* Data */}
      <Section title="Data">
        <div className="space-y-3">
          <button
            onClick={handleExport}
            className="w-full py-2.5 rounded-lg border border-[#2A2620] text-sm text-[#E8E2D6]/70 hover:bg-[#1A1710] transition text-left px-4"
          >
            Export all data as JSON
          </button>

          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full py-2.5 rounded-lg border border-[#B87070]/30 text-sm text-[#B87070] hover:bg-[#B87070]/10 transition text-left px-4"
            >
              Delete all data
            </button>
          ) : (
            <div className="bg-[#B87070]/10 border border-[#B87070]/30 rounded-lg p-4">
              <p className="text-sm text-[#B87070] mb-3">Are you sure? This will permanently delete all your Neurova data.</p>
              <div className="flex gap-2">
                <button onClick={handleDelete} className="px-4 py-2 rounded-lg bg-[#B87070] text-white text-sm font-medium">
                  Yes, delete everything
                </button>
                <button onClick={() => setShowDeleteConfirm(false)} className="px-4 py-2 rounded-lg border border-[#2A2620] text-sm text-[#E8E2D6]/50">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </Section>

      {/* Save */}
      <div className="flex items-center gap-4">
        <button
          onClick={save}
          className="px-8 py-2.5 rounded-lg bg-[#C4956A] text-[#0B0B09] font-bold text-sm hover:brightness-110 transition"
        >
          Save Settings
        </button>
        {saved && <span className="text-sm text-[#7D8E63]">Saved!</span>}
      </div>

      {/* About */}
      <div className="text-xs text-[#E8E2D6]/20 space-y-1 pt-4 border-t border-[#2A2620]">
        <p>Neurova v1.0.0</p>
        <p>All data stored locally on your device. Zero network requests.</p>
        <p>Your data never leaves your machine.</p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-[#1A1710] rounded-2xl p-6 border border-[#2A2620]">
      <h2 className="text-sm font-display font-bold text-[#E8E2D6] mb-4">{title}</h2>
      {children}
    </div>
  );
}
