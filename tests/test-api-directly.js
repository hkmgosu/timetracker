// Direct API test with the actual project UUID
const { default: fetch } = require('node-fetch');

async function testTaskAPI() {
    console.log('🧪 Testing task creation API directly...');

    try {
        const taskData = {
            nombre: "Direct API Test Task",
            descripcion: "Testing task creation with proper project UUID",
            estado: "active",
            prioridad: 3,
            horas_estimadas: 2,
            facturable: true,
            proyecto_id: "4103899f-afce-4dad-bd5c-bd820861bd2e", // The "asdasd" project UUID
            propietario_id: "bcdcd017-790d-4e46-8e1e-be3ba5ff62e6", // Admin user ID
            actividad_tipo: "development"
        };

        console.log('🔍 Sending data:', JSON.stringify(taskData, null, 2));

        const response = await fetch('http://localhost:3000/api/tasks', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': 'next-auth.session-token=eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..mVHV-rXIHGa5ZjXH.BXXhXhXPxqCjxONQvPpBf5_Nkwl3gHgA7iIi8W9nXb4oSjvF2ViNnGtS8hNjZ7XjAwN4ByY0YlRgDjFtRzUeVXNqI9O3JYRfOmPcOiNbLnZv3x8oPlAzJbZdYgPb.UhQ-tJPNdDxqWjHjMXYb1w'
            },
            body: JSON.stringify(taskData)
        });

        console.log('📋 Response status:', response.status);
        const responseText = await response.text();
        console.log('📋 Response text:', responseText);

        if (response.ok) {
            const result = JSON.parse(responseText);
            console.log('✅ SUCCESS! Task created:', result);
        } else {
            console.log('❌ FAILED! Error response:', responseText);

            try {
                const errorData = JSON.parse(responseText);
                console.log('📋 Error details:', errorData);
            } catch (e) {
                console.log('📋 Could not parse error as JSON');
            }
        }

    } catch (error) {
        console.error('❌ Request failed:', error.message);
    }
}

testTaskAPI();