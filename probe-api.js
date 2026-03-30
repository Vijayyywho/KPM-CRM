
const API_KEY = 'pk_67321364_XNNJTM28JHGWL9G4KCE7XJJ1ATC3NSHT';
const LIST_ID = '901608095774'; // Sai Ram Enterprises

async function test() {
    console.log(`Testing List ID: ${LIST_ID}`);
    try {
        const response = await fetch(`https://api.clickup.com/api/v2/list/${LIST_ID}`, {
            headers: { Authorization: API_KEY }
        });
        console.log(`List Info Status: ${response.status}`);
        const listData = await response.json();
        console.log('List Name:', listData.name);

        const tasksResponse = await fetch(`https://api.clickup.com/api/v2/list/${LIST_ID}/task`, {
            headers: { Authorization: API_KEY }
        });
        console.log(`Tasks Status: ${tasksResponse.status}`);
        const tasksData = await tasksResponse.json();
        console.log(`Tasks Found: ${tasksData.tasks?.length || 0}`);
    } catch (e) {
        console.error('Test Failed:', e.message);
    }
}

test();
