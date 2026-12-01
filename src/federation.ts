import { loadRemote, registerRemotes } from '@module-federation/enhanced/runtime';
import { lazy } from 'react';
import type { ComponentType } from 'react';

type Go2AnotherPageProps = {
    onGo2AnotherPage?: () => void;
};

type RemotePageProps = {
    'remoteProduct/Page': Go2AnotherPageProps;
    'remoteOrder/Page': Go2AnotherPageProps;
    'remote/FormPreview': Go2AnotherPageProps;
};


export async function registerRuntimeRemotes() {
    const response = await fetch('/remotes.json', { cache: 'no-cache' });
    if (!response.ok) {
        throw new Error(`无法读取 Remote 配置（HTTP ${response.status}）`);
    }

    const remotes: Parameters<typeof registerRemotes>[0] = await response.json();
    registerRemotes(remotes);
}

export function remotePage<Id extends keyof RemotePageProps>(id: Id) {
    return lazy(async () => {
        const module = await loadRemote<{
            default: ComponentType<RemotePageProps[Id]>;
        }>(id);

        if (!module?.default) {
            throw new Error(`${id} 缺少默认导出的组件`);
        }

        return module;
    });
}