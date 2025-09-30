const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log('🧪 TEAM ASSIGNMENT TEST - Post Server Restart\n');

    // Enable detailed logging
    page.on('console', msg => {
      console.log(`🖥️ [BROWSER] ${msg.text()}`);
    });

    // LOGIN
    console.log('1️⃣ ADMIN LOGIN...');
    await page.goto('http://localhost:3000/login');
    await page.waitForTimeout(1500);

    await page.fill('input[type="email"]', 'admin@gux.tech');
    await page.fill('input[type="password"]', 'Test123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ Login successful!\n');

    // GO TO PROJECT FORM
    console.log('2️⃣ OPENING PROJECT FORM...');
    await page.goto('http://localhost:3000/projects/new');
    await page.waitForSelector('#project-name', { timeout: 10000 });
    console.log('✅ Project form loaded!\n');

    // WAIT FOR SESSION TO LOAD PROPERLY
    console.log('3️⃣ MONITORING SESSION AND TEAMS LOADING...');

    for (let i = 1; i <= 15; i++) {
      await page.waitForTimeout(2000);

      // Check session and teams loading
      const contextInfo = await page.evaluate(() => {
        return {
          checkboxCount: document.querySelectorAll('div[role="group"] input[type="checkbox"]').length,
          teamSectionVisible: !!document.querySelector('text=Equipos Asignados, [class*="team"], [class*="equipo"]'),
          currentUrl: window.location.href
        };
      });

      console.log(`   Check ${i}/15:`, contextInfo);

      // If teams loaded successfully, break
      if (contextInfo.checkboxCount > 0) {
        console.log(`   ✅ SUCCESS! Found ${contextInfo.checkboxCount} team checkboxes!`);
        console.log('   🎯 Teams are loading correctly after server restart');
        break;
      }

      // If we reach the last check without teams
      if (i === 15) {
        console.log('   ❌ Teams still not loading after 30 seconds');
        console.log('   🔍 This indicates the session/teams loading issue persists');
      }
    }

    console.log('\n4️⃣ VERIFICATION SUMMARY:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    const finalCheck = await page.evaluate(() => {
      const checkboxes = document.querySelectorAll('div[role="group"] input[type="checkbox"]');
      const teamSection = !!document.querySelector('text=Equipos Asignados, [class*="team"], [class*="equipo"]');

      return {
        teamCheckboxes: checkboxes.length,
        teamSectionExists: teamSection,
        url: window.location.href
      };
    });

    if (finalCheck.teamCheckboxes > 0) {
      console.log('✅ ISSUE RESOLVED - Teams loading correctly');
      console.log(`✅ Found ${finalCheck.teamCheckboxes} team assignment checkboxes`);
      console.log('✅ Project creation with team assignment ready to test');
    } else {
      console.log('❌ ISSUE PERSISTS - Teams not loading');
      console.log('❌ Session authentication or context loading still problematic');
      console.log('❌ May need deeper investigation of ProjectsContext');
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🔍 Browser staying open for manual verification...');
    console.log('   You can manually test project creation with teams now');

    // Keep browser open for manual testing
    await new Promise(() => {});

  } catch (error) {
    console.error('\n❌ ERROR during team assignment test:', error.message);
    console.log('🔍 Browser staying open for debugging...');
    await new Promise(() => {});
  }
})();