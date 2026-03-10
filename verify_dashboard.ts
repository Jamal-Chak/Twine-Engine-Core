import http from 'http';

function check(url: string) {
    return new Promise((resolve) => {
        http.get(url, (res) => {
            console.log(`[${res.statusCode}] ${url}`);
            resolve(res.statusCode === 200);
        }).on('error', (e) => {
            console.log(`[ERR] ${url}: ${e.message}`);
            resolve(false);
        });
    });
}

async function run() {
    console.log('--- Dashboard Health Check ---');
    const root = await check('http://localhost:4000/');
    const apiCheck = await check('http://localhost:4000/api/check');
    const apiGraph = await check('http://localhost:4000/api/graph');

    if (root && apiCheck && apiGraph) {
        console.log('\n✅ Dashboard is HEALTHY');
    } else {
        console.log('\n❌ Dashboard has ISSUES');
        process.exit(1);
    }
}

run();
