// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Yargs from "yargs";
import { hideBin } from "yargs/helpers";

import { cleanCommand } from "./commands/clean.js";
import { generateWorkspaceDataCommand } from "./commands/generate-workspace-data.js";
import { prettyBindingCommand } from "./commands/pretty-binding.js";
import { seedCommand } from "./commands/seed.js";
import { uploadWorkspaceCommand } from "./commands/upload-workspace.js";
import { waitOnCommand } from "./commands/wait-on.js";

Yargs(hideBin(process.argv))
	.usage("$0 <command> [options...] [--help]")
	.demandCommand(1)
	.command(seedCommand)
	.command(cleanCommand)
	.command(waitOnCommand)
	.command(uploadWorkspaceCommand)
	.command(generateWorkspaceDataCommand)
	.command(prettyBindingCommand)
	.parse();
