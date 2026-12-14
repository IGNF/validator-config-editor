import { expect, test, type Page } from '@playwright/test'
import { serveCopy, type TempServer } from './support/serve'

let server: TempServer

test.beforeEach(async ({ page }) => {
  server = await serveCopy()
  await page.goto(`${server.url}#/cnig_PLU_2017/files.json`)
  await expect(page.getByRole('heading', { name: 'Modèle cnig_PLU_2017' })).toBeVisible()
})
test.afterEach(() => server.stop())

const source = async (page: Page) => {
  await page.getByRole('tab', { name: 'Source' }).click()
  const data = JSON.parse((await page.getByTestId('source').textContent())!)
  await page.getByRole('tab', { name: 'Vue' }).click()
  return data
}

test('active, modifie et retire les options par défaut, plugins compris', async ({ page }) => {
  await page.getByTestId('option-min-size-tolerance-switch').getByRole('checkbox').check()
  await page.getByTestId('min-size-tolerance-1-2').getByRole('textbox').fill('50')
  await page.getByTestId('option-complexity-tolerance-switch').getByRole('checkbox').check()
  await page.getByRole('combobox', { name: 'Plugins par défaut (plugins)' }).fill('CNIG')
  await page.keyboard.press('Enter')
  await page.getByRole('combobox', { name: 'Encodage des données (encoding)' }).fill('LATIN1')
  await page.keyboard.press('Enter')
  await page.getByTestId('option-dgpr-tolerance').getByRole('textbox').fill('10')
  await page.getByTestId('option-dgpr-skip-inclusion').getByRole('checkbox').check()
  await expect(page.getByTestId('problems-count')).toHaveText('0 problème')

  let data = await source(page)
  expect(data.defaultOptions).toEqual({
    'min-size-tolerance': '[[-1, -1, -1], [1, 1, 50]]',
    'complexity-tolerance': '[[50000, 500, 500, 0.1, 50000], [200000, 1000, 1000, 1, 50000]]',
    plugins: 'CNIG',
    encoding: 'LATIN1',
    'dgpr-tolerance': '10',
    'dgpr-skip-inclusion': 'true',
  })

  await page.getByTestId('option-min-size-tolerance-switch').getByRole('checkbox').uncheck()
  await page.getByTestId('option-complexity-tolerance-switch').getByRole('checkbox').uncheck()
  await page.getByTestId('option-plugins-field').locator('.v-field__clearable .v-icon').click()
  await page.getByTestId('option-encoding-field').locator('.v-field__clearable .v-icon').click()
  await page.getByTestId('option-dgpr-tolerance').getByRole('textbox').fill('')
  await page.getByTestId('option-dgpr-skip-inclusion').getByRole('checkbox').uncheck()
  data = await source(page)
  expect(data).not.toHaveProperty('defaultOptions')
})
