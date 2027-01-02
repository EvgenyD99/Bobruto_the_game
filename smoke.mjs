import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const url = process.argv[2] || "http://localhost:4180/";
const asset = readFileSync("dist/index.html", "utf8").match(
  /assets\/[^"]+.js/,
)[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/google-chrome",
});
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 844, height: 390 }
        : { width: 1280, height: 720 },
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
      isMobile: mobile,
    });
    // Queue reads and navigation behind writes issued by the preceding action.
    const readSave = () => page.evaluate(() => navigator.locks.request(
      "bobruto-v1", () => JSON.parse(localStorage.getItem("bobruto-v1"))
    ));
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (let i = 0; i < 12; i++) {
      const response = await page.goto(url + "?release=" + asset.split("/")[1]);
      if (response.ok() && (await response.text()).includes(asset)) break;
      if (i === 11) throw Error("Pages did not serve " + asset);
      await page.waitForTimeout(5000);
    }
    await page.getByText("Начать обучение", { exact: false }).click();
    await page.getByRole("button", { name: "Пропустить", exact: true }).click();
    const waitTask = (word) =>
      page.waitForFunction(
        (w) => document.querySelector("main").ariaLabel?.includes(w),
        word,
        { timeout: 8000 },
      );
    await waitTask(mobile ? "Удар" : "палкой");
    if (mobile) {
      await page.waitForFunction(() => !!document.fullscreenElement);
    }
    await page.waitForFunction(() => {
      const rect = document.querySelector("canvas").getBoundingClientRect();
      return (
        rect.left === 0 &&
        rect.top === 0 &&
        rect.width === innerWidth &&
        rect.height === innerHeight
      );
    });
    if (mobile) {
      const session = await page.context().newCDPSession(page);
      const { x, y, width, height } = await page.locator("main").boundingBox();
      const touch = (type, ...ps) =>
        session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: ps.map(([a, b, id]) => ({
            x: x + (a * width) / 1280,
            y: y + (b * height) / 720,
            id,
          })),
        });
      await touch("touchStart", [146, 565, 1]);
      await touch("touchMove", [227, 565, 1]);
      await page.waitForTimeout(740);
      await touch("touchEnd");
      await touch("touchStart", [1050, 621, 2]);
      await waitTask("сюрикен");
      await touch("touchEnd");
    } else {
      await page.keyboard.down("d");
      await page.waitForTimeout(740);
      await page.keyboard.up("d");
      await page.keyboard.down("j");
      await waitTask("сюрикен");
      await page.keyboard.up("j");
    }
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null,
    );
    await page.context().setOffline(true);
    await page.goto(url);
    await page.getByText("Начать обучение", { exact: false }).waitFor();
    await page.evaluate(() =>
      localStorage.setItem(
        "bobruto-v1",
        JSON.stringify({
          level: 5,
          tail: true,
          bossRetry: { kills: 49, elapsed: 150 },
        }),
      ),
    );
    await page.reload();
    const retry = page.getByRole("button", { name: "Реванш со Стражем" });
    if (mobile) await retry.tap();
    else await retry.click();
    await waitTask("Деревянный страж");
    const choose = async (name) => {
      const button = page.getByRole("button", { name });
      if (mobile) await button.tap();
      else await button.click();
    };
    const original = await page.evaluate(() =>
      localStorage.getItem("bobruto-v1"),
    );
    await page.goto(url + "#tour");
    await page.waitForSelector("#tour");
    await waitTask("Скрытая Плотина");
    const pauseTrial = async () => {
      if (!mobile) return page.keyboard.press("Escape");
      const rect = await page.locator("main").boundingBox();
      await page.touchscreen.tap(rect.width * 0.95, rect.height * 0.074);
    };
    await pauseTrial();
    await choose("Тест баланса");
    await page.selectOption("#start", { index: 1 });
    await choose("Начать бой");
    await waitTask("Страж академии II · 750");
    await pauseTrial();
    await choose("Повторить");
    await waitTask("Страж академии II · 750");
    await pauseTrial();
    await choose("Настройки боя");
    await page.selectOption("#foe", { index: 1 });
    await page.selectOption("#level", { index: 6 });
    await page.selectOption("#start", { index: 0 });
    await page.getByLabel("Жилет").check();
    await choose("Начать бой");
    await waitTask("Сэйро I · 2000");
    await pauseTrial();
    assert.match(await page.locator("#screen").innerText(), /170 .*170/);
    await choose("Настройки боя");
    await page.selectOption("#foe", { label: "Барсунуки" });
    await page.selectOption("#start", { index: 1 });
    await choose("Начать бой");
    await waitTask("Барсунуки II · 1200");
    await pauseTrial();
    await choose("Настройки боя");
    await choose("В деревню");
    await waitTask("Скрытая Плотина");
    await page.keyboard.press("m");
    await choose("Лес Тысячи Пней");
    await page.waitForFunction(
      () => document.querySelector("main").ariaLabel?.endsWith("· Лес Тысячи Пней"), null, { timeout: 20000 },
    );
    const gateArea = await page.locator("main").boundingBox();
    if (mobile) await page.touchscreen.tap(gateArea.width * 0.9, gateArea.height * 0.84);
    else await page.keyboard.press("e");
    await choose("Войти в лес");
    await waitTask("Поляна 1/3");
    // All three glades and the sprite atlas must survive a cold offline start.
    assert.ok(await page.evaluate(async () => {
      const assets = ["bridge", "falls", "cedar", "atlas"];
      const cached = await Promise.all(assets.map(name => caches.match("./forest/" + name + ".webp")));
      return cached.every(response => response?.ok);
    }));
    await pauseTrial();
    await choose("В деревню");
    await waitTask("Скрытая Плотина");
    await page.keyboard.press("j");
    await choose("Бестиарий");
    assert.equal(await page.locator(".medals > span").count(), 2);
    await choose("В журнал");
    await choose("Путь ниндзя");
    await choose("Достижения");
    assert.equal(await page.locator(".medals > span").count(), 8);
    await choose("В журнал");
    await choose("Доска заданий");
    await choose("Не тот мешок");
    await choose("К доске");
    await choose("Три узла");
    await choose("Взять задание");
    await waitTask("Ивао · Ивао");
    const area = await page.locator("main").boundingBox();
    if (mobile) await page.touchscreen.tap(area.width * 0.90, area.height * 0.84);
    else await page.keyboard.press("e");
    await choose("Начать");
    await waitTask("Узел 1");
    await pauseTrial();
    await choose("В деревню");
    await waitTask("Скрытая Плотина");
    await page.keyboard.press("j");
    await choose("Доска заданий");
    await choose("Меткий хвост");
    await choose("Взять задание");
    await choose("Выйти без сохранения");
    await page.getByText("Реванш со Стражем", { exact: true }).waitFor();
    assert.equal(
      await page.evaluate(() => localStorage.getItem("bobruto-v1")),
      original,
    );
    // An existing graduate must be able to enter the village offline.
    await page.evaluate(() =>
      localStorage.setItem(
        "bobruto-v1",
        JSON.stringify({ level: 6, won: true, tail: true }),
      ),
    );
    await page.reload();
    await choose("В деревню");
    await choose("Показать карту");
    await choose("Моти");
    await waitTask("· Моти");
    assert.ok(
      await page.evaluate(() => {
        const street = document.querySelector("main > canvas:last-of-type");
        return (
          !street.hidden &&
          street.width === Math.round(innerWidth * devicePixelRatio) &&
          street.height === Math.round(innerHeight * devicePixelRatio)
        );
      }),
    );
    if (mobile) {
      const rect = await page.locator("main").boundingBox();
      await page.touchscreen.tap(
        rect.x + rect.width * 0.9,
        rect.y + rect.height * 0.84,
      );
    } else await page.keyboard.press("e");
    await choose("Я найду его!");
    await choose("Дальше");
    await readSave();
    await page.reload();
    await choose("В деревню");
    await waitTask("Загляни в лапшичную");
    // All street tiles must decode on the installed offline copy.
    assert.ok(
      await page.evaluate(async () => {
        const tiles = Array.from({ length: 12 }, (_, i) => {
          const image = new Image();
          image.src = "./streets/" + i + ".webp";
          return image;
        });
        await Promise.all(tiles.map((image) => image.decode()));
        return tiles.every(
          (image) =>
            image.naturalWidth === 1098 && image.naturalHeight === 1098,
        );
      }),
    );
    // Previous graduates have no stowed field. All earned gear should work offline.
    await pauseTrial();
    await choose("В меню");
    await page.evaluate(() => localStorage.setItem("bobruto-v1", JSON.stringify({
      level: 7, won: true, done: [0, 1, 2, 4], village: { intro: true, ramen: 2 },
    })));
    await page.reload();
    await choose("В деревню");
    await waitTask("Скрытая Плотина");
    if (mobile) {
      const r = await page.locator("main").boundingBox();
      await page.touchscreen.tap(r.width * 785/1280, r.height * 46/720);
    } else await page.keyboard.press("b");
    const detail = page.locator(".details");
    await detail.waitFor();
    assert.equal(await page.locator(".slots button").count(), 15);
    assert.equal(await page.locator(".slots").evaluate(el => getComputedStyle(el).display), "grid");
    assert.match(await detail.innerText(), /Боевая дубинка/);
    await choose("Катана");
    await choose("Взять");
    assert.match(await detail.innerText(), /Надето/);
    await choose("Ореховый жилет");
    await choose("Снять");
    await choose("Закрыть");
    await page.keyboard.press("i");
    assert.match(await page.locator("#screen").innerText(), /Здоровье 100/);
    await readSave();
    await page.reload();
    await choose("Инвентарь");
    assert.match(await detail.innerText(), /Катана/);
    await choose("Боевая дубинка");
    await choose("Взять");
    await choose("Ореховый жилет");
    await choose("Надеть");
    await choose("Закрыть");
    await choose("В деревню");
    await waitTask("Скрытая Плотина");
    await page.keyboard.press("j");
    await choose("Доска заданий");
    await choose("Меткий хвост");
    assert.match(await page.locator("#screen").innerText(), /Повторить задание/);
    await choose("К доске");
    await choose("Назад");
    await choose("Закрыть");
    await page.keyboard.press("i");
    assert.match(await page.locator("#screen").innerText(), /Здоровье 120/);
    // Forge from a legacy profile, offline. Only one charm can be worn.
    await choose("Закрыть");
    await page.keyboard.press("m");
    await choose("Кузница");
    await page.waitForFunction(() => document.querySelector("main").ariaLabel.endsWith("· Кузница"), null, {timeout: 20000});
    if (mobile) await page.touchscreen.tap(844 * .9, 390 * .84);
    else await page.keyboard.press("e");
    await page.locator(".forge").waitFor();
    assert.ok(await page.locator(".forge").evaluate(async el => {
      const img = new Image();
      img.src = getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)[1];
      await img.decode();
      return img.naturalWidth > 900;
    }));
    await choose("Как это работает?");
    await choose("К рецептам");
    await choose("Дубок");
    assert.match(await page.locator(".forge").innerText(), /найди ещё 4/);
    assert.equal((await readSave()).lesson, "oak");
    await choose("К воротам леса");
    await page.waitForFunction(() => document.querySelector("main").ariaLabel.endsWith("· Лес Тысячи Пней"), null, {timeout: 20000});
    // Leave the village before seeding loot so its pagehide checkpoint runs first.
    await page.reload();
    await page.getByText("В деревню", { exact: true }).waitFor();
    await page.evaluate(() => {
      const p = JSON.parse(localStorage.getItem("bobruto-v1"));
      p.loot = { wood: 7, resin: 5, mushroom: 5 };
      localStorage.setItem("bobruto-v1", JSON.stringify(p));
    });
    await page.reload();
    await choose("В деревню");
    await waitTask("Скрытая Плотина");
    await page.keyboard.press("j");
    await choose("Кузница");
    assert.ok(await page.locator(".forge").evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
    await choose("Создать «Дубок»");
    await choose("Надеть");
    assert.deepEqual((await readSave()).loot, { wood: 3, resin: 3, mushroom: 5 });
    await choose("Дубок");
    assert.equal(await page.getByRole("button", { name: /Создать/ }).count(), 0);
    await choose("К рецептам");
    await choose("Родник");
    await choose("Создать «Родник»");
    await choose("Выйти");
    assert.deepEqual((await readSave()).loot, { wood: 0, resin: 0, mushroom: 5 });
    await page.reload();
    await choose("В деревню");
    await waitTask("Скрытая Плотина");
    await page.keyboard.press("i");
    assert.match(await page.locator("#screen").innerText(), /Здоровье 130.*Чакра 50/);
    await choose("Инвентарь");
    await choose("Родник");
    await choose("Надеть");
    await choose("Закрыть");
    assert.match(await page.locator("#screen").innerText(), /Здоровье 120.*Чакра 60/);
    assert.deepEqual((await readSave()).crafted, ["oak", "spring"]);
    assert.deepEqual(errors, []);
    console.log(
      mobile ? "Touch" : "Keyboard",
      url,
      asset,
      "tutorial and offline launch OK",
    );
    await page.context().close();
  }
} catch (error) {
  // Keep the failing action and location visible in the Actions check summary.
  if (process.env.GITHUB_ACTIONS) {
    const message = String(error.stack || error).slice(0,2000)
      .replaceAll("%","%25").replaceAll("\r","%0D").replaceAll("\n","%0A");
    console.error("::error file=smoke.mjs::" + message);
  }
  throw error;
} finally {
  await browser.close();
}
