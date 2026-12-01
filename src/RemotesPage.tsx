import {useState} from 'react';
import type {FormEvent} from 'react';
import {Link} from 'react-router';
import {addRuntimeRemote} from './federation';
import type {RuntimePage} from './federation';
import './remotes.css';

type RemotesPageProps = {
    pages: RuntimePage[];
    getPagePath: (page: RuntimePage) => string | undefined;
    onAdd: (page: RuntimePage) => void;
};

export default function RemotesPage({pages, getPagePath, onAdd}: RemotesPageProps) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [savedName, setSavedName] = useState('');

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) {
            return;
        }

        const form = event.currentTarget;
        const fields = new FormData(form);
        setSaving(true);
        setError('');
        setSavedName('');
        try {
            const page = await addRuntimeRemote({
                name: String(fields.get('name')),
                entry: String(fields.get('entry')),
                exposedModule: String(fields.get('exposedModule')),
                entryGlobalName: String(fields.get('entryGlobalName')),
            });
            onAdd(page);
            form.reset();
            setSavedName(page.config.name);
        } catch (error) {
            setError(error instanceof Error ? error.message : '无法保存远程页面。');
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="remotes-page">
            <h1>远程页面管理</h1>
            <section aria-labelledby="configured-remotes">
                <h2 id="configured-remotes">已配置的远程页面</h2>
                {pages.length === 0 ? <p>当前没有已配置的远程页面。</p> : (
                    <ul className="remote-list">
                        {pages.map((page) => {
                            const {name, entry, exposedModule} = page.config;
                            const path = getPagePath(page);
                            return (
                                <li key={name}>
                                    <div>
                                        <strong>{name}</strong>
                                        {exposedModule && (
                                            <code className="remote-module">{exposedModule === '.' ? '.' : `./${exposedModule}`}</code>
                                        )}
                                        <code className="remote-entry">{entry}</code>
                                    </div>
                                    {path ? <Link to={path} aria-label={`打开 ${name}`}>打开</Link> : <span>未配置页面模块</span>}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>

            <section aria-labelledby="add-remote">
                <h2 id="add-remote">添加远程页面</h2>
                <form onSubmit={handleSubmit}>
                    <fieldset disabled={saving} aria-label="远程页面配置">
                        <label>Remote 名称<input name="name" placeholder="remoteInventory" required/></label>
                        <label>远程入口 URL<input name="entry" type="url" placeholder="https://example.com/mf-manifest.json" required/></label>
                        <label>暴露模块名<input name="exposedModule" placeholder="./Page" required/></label>
                        <label>入口全局名称（选填）<input name="entryGlobalName" placeholder="remoteInventory"/></label>
                        <button type="submit">{saving ? '正在保存…' : '添加页面'}</button>
                    </fieldset>
                    {error && <p role="alert">{error}</p>}
                    {savedName && <p role="status">已添加 {savedName}。</p>}
                </form>
            </section>
        </div>
    );
}
