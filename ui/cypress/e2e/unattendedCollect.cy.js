/* global cy, it, describe, beforeEach, afterEach, expect */

const COLLECTED = 0x4;

// The rows of the unattended collect in the queue JSON
function unattendedRows(node, rows = []) {
  if (Array.isArray(node)) {
    for (const child of node) {
      unattendedRows(child, rows);
    }
  } else if (node && typeof node === 'object') {
    if (node.type === 'UnattendedCollect') {
      rows.push(node);
    }
    for (const child of Object.values(node)) {
      unattendedRows(child, rows);
    }
  }
  return rows;
}

// Waits until the 8 rows of the unattended collect are collected
function waitUntilCollected(tries = 60) {
  cy.request('/mxcube/api/v0.1/queue/').then(({ body }) => {
    const rows = unattendedRows(body);
    const collected = rows.filter((row) => row.state === COLLECTED);
    if (rows.length === 8 && collected.length === 8) {
      return;
    }
    expect(tries, 'tries left').to.be.greaterThan(0);
    cy.wait(1000);
    waitUntilCollected(tries - 1);
  });
}

function addUnattendedCollect() {
  cy.findByText('Sample-2:02').should('be.visible').rightclick();
  cy.findByRole('menu').within(() => {
    cy.findByText('Unattended collect').click();
  });
  cy.findByRole('button', { name: 'Add to Queue' }).click();
  cy.findByRole('link', { name: /Data collection/u, hidden: true }).click();
}

describe('unattended collect', () => {
  beforeEach(() => {
    cy.loginWithControl();
    cy.clearSamples();
    cy.findByRole('link', { name: /Samples/u, hidden: true }).click();
    cy.findByRole('button', { name: /Other LIMS Options/u }).click();
    cy.findByRole('button', { name: /Get samples from SC/u }).click();
  });

  afterEach(() => {
    // Unmount sample if mounted
    cy.findByRole('link', { name: /Equipment/u, hidden: true }).click();
    cy.get('body').then(($body) => {
      if ($body.find('button:contains("Unmount")').length > 0) {
        cy.findByRole('button', { name: /Unmount/u }).click();
      }
    });
  });

  it('edits the acquisition parameters and removes the task group', () => {
    addUnattendedCollect();

    // The tasks of the mounted sample are shown
    cy.findByText('Queued Samples (1)').should('be.visible').click();
    cy.findByRole('button', { name: /Mount/u }).click();
    cy.findByText('Sample: Sample-2:02').should('be.visible').click();
    cy.findByText('Unattended collect (0/8)').should('be.visible');
    cy.findByText('8. Unmount').should('be.visible');

    cy.findByTitle('Edit the acquisition parameters').click();
    cy.findByLabelText('Number of images').clear();
    cy.findByLabelText('Number of images').type('25');
    cy.findByRole('button', { name: 'Change' }).click();
    cy.findByText('Unattended collect (0/8)').should('be.visible');
    cy.findByText('8. Unmount').should('be.visible');

    cy.findByTitle('Edit the acquisition parameters').click();
    cy.findByLabelText('Number of images').should('have.value', '25');
    cy.findByRole('button', { name: 'Close' }).click();

    cy.findByTitle('Remove the unattended collect').click();
    cy.findByText('Unattended collect (0/8)').should('not.exist');
    cy.findByText('8. Unmount').should('not.exist');
  });

  it('queues the tasks of a sample and runs them', () => {
    addUnattendedCollect();
    cy.findByText('Queued Samples (1)').should('be.visible');

    cy.findByRole('button', { name: 'Run Queue' }).click();
    cy.findByRole('button', { name: 'Collect' }).click();

    waitUntilCollected();
  });
});
