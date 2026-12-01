import { loadRemote, registerRemotes } from '@module-federation/enhanced/runtime';
import { lazy } from 'react';
import type { ComponentType } from 'react';
import type { RemoteConfig } from './remoteConfig';

type Go2AnotherPageProps = {
    onGo2AnotherPage?: () => void;
};

export async function registerRuntimeRemotes() {
    const response = await fetch('/remotes.json', { cache: 'no-cache' });
    if (!response.ok) {
        throw new Error(`无法读取 Remote 配置（HTTP ${response.status}）`);
    }

    const remotes: RemoteConfig[] = await response.json();
    registerRemotes(remotes.map(toFederationRemote));
    return remotes.map(toRuntimePage);
}

function toFederationRemote({ name, entry, entryGlobalName }: RemoteConfig) {
    return { name, entry, ...(entryGlobalName && { entryGlobalName }) };
}

function toRuntimePage(config: RemoteConfig) {
    const { name, exposedModule } = config;
    const Component = exposedModule
        ? remotePage(exposedModule === '.' ? name : `${name}/${exposedModule}`)
        : undefined;
    return { config, Component };
}

export type RuntimePage = ReturnType<typeof toRuntimePage>;

export async function addRuntimeRemote(config: RemoteConfig): Promise<RuntimePage> {
    const response = await fetch('/api/remotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
    });
    if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.message ?? `无法保存远程页面（HTTP ${response.status}）`);
    }

    const saved: RemoteConfig = await response.json();
    registerRemotes([toFederationRemote(saved)]);
    return toRuntimePage(saved);
}

export function remotePage(id: string) {
    return lazy(async () => {
        const module = await loadRemote<{
            default: ComponentType<Go2AnotherPageProps>;
        }>(id);

        if (!module?.default) {
            throw new Error(`${id} 缺少默认导出的组件`);
        }

        return module;
    });
}
