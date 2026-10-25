// Run in the API image with this file as stdin. Read-only; never logs the full configuration.
import {loadProviderSettings,providerConfigurationSummary} from './dist/local/provider-registry.js';
import {DecisionGateway} from './dist/local/decision-providers.js';
import {ProposalGateway} from './dist/local/rag-proposal-engine.js';
const settings=await loadProviderSettings();
console.log(JSON.stringify({configuration:providerConfigurationSummary(settings),availability:{classification:new DecisionGateway(undefined,settings.decisions).availability(),generation:new ProposalGateway(settings.generation).availability()}}));
if(settings.configuration.source==='invalid')process.exitCode=1;
