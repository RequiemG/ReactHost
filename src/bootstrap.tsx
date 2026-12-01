import { createRoot } from 'react-dom/client';
import App from './App';
import { registerRuntimeRemotes } from './federation';

const container = document.getElementById('root');
if (!container) {
    throw new Error('找不到挂载节点 #root');
}

const root = createRoot(container);

async function start() {
    try {
        const initialPages = await registerRuntimeRemotes();
        root.render(<App initialPages={initialPages} />);
    } catch (error) {
        console.error(error);
        root.render(<p role="alert">Host 无法读取 Remote 配置。</p>);
    }
}

void start();
