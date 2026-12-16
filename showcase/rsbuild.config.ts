// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as Path from "path";

import { defineConfig, type RsbuildConfig } from "@rsbuild/core";
import { pluginBabel } from "@rsbuild/plugin-babel";
import { pluginReact } from "@rsbuild/plugin-react";
import { pluginStyledComponents } from "@rsbuild/plugin-styled-components";
import { IgnorePlugin, SwcJsMinimizerRspackPlugin } from "@rspack/core";

import packageJson from "./package.json" with { type: "json" };

const supportedLocales = ["en-US", "en_GB", "de", "fr"];

const PATH = {
	HTML: Path.join(__dirname, "resources", "template.html"),
	DEV_LANDING: Path.join(__dirname, "resources", "dev-landing"),
	SRC: Path.join(__dirname, "src"),
	ENTRY: Path.join(__dirname, "src", "index.tsx"),
	COMPOSABLE_ENTRY: Path.join(__dirname, "src", "composable.appsetup.tsx")
};

const entries: Record<string, { path: string; title: string }> = {
	app: { path: PATH.ENTRY, title: "Relationship Engine Showcase" },
	"composable-app": { path: PATH.COMPOSABLE_ENTRY, title: "[Composable] Relationship Engine Showcase" }
};

const config: ReturnType<typeof defineConfig> = defineConfig(({ env }) => {
	return {
		server: {
			// Rsbuild 2 defaults to `localhost`, which Linux resolves to `::1` only: IPv4 clients get refused.
			host: "127.0.0.1",
			port: 17000,
			strictPort: true,
			publicDir: [{ name: PATH.DEV_LANDING, copyOnBuild: false }],
			proxy: [
				// root-level passthrough: e2e/support/global-setup.ts and global-teardown.ts seed/clean
				// the DB by hitting BASE_URL directly (no entry prefix), unlike the browser-facing entries below
				{
					context: ["/api", "/cs"],
					target: `http://localhost:17090`,
					secure: false,
					changeOrigin: true
				},
				...Object.keys(entries).flatMap((entryName) =>
					["/api", "/cs"].map((base) => ({
						context: [`/${entryName}${base}`],
						target: `http://localhost:17090`,
						secure: false,
						changeOrigin: true,
						pathRewrite: { [`^/${entryName}${base}`]: base }
					}))
				)
			]
		},
		source: {
			entry: Object.fromEntries(Object.entries(entries).map(([name, entry]) => [name, entry.path])),
			include: [PATH.SRC],
			define: {
				__A12_MODEL_VERSIONS__: JSON.stringify({}),
				__VERSION__: `"${packageJson.version}"`,
				SC_DISABLE_SPEEDY: false
			}
		},
		resolve: {
			dedupe: ["immutable", "clsx", "scheduler", "react-is"],
			alias: {
				// caused by react-dnd
				"react/jsx-runtime.js": "react/jsx-runtime"
			}
		},
		html: {
			template: PATH.HTML,
			templateParameters: ({ entryName }) => entries[entryName as keyof typeof entries],
			outputStructure: "nested"
		},
		plugins: [
			pluginReact(),
			pluginStyledComponents(),
			pluginBabel({
				include: [PATH.SRC],
				exclude: /node_modules/
			})
		],
		tools: {
			rspack: {
				// The dev server resolves relationshipengine-core / crud-core to their TypeScript sources (see
				// the `@com.mgmtp.a12.relationshipengine/source` export condition): no `lib/` build or watcher
				// needed. A production build keeps the `lib/` consumers install. "..." keeps the default conditions.
				resolve: {
					conditionNames: env === "development" ? ["@com.mgmtp.a12.relationshipengine/source", "..."] : ["..."]
				},
				plugins: [
					new IgnorePlugin({
						resourceRegExp: new RegExp(`^date-fns/locale/(?!${supportedLocales.join("|")}).*$`)
					})
				],
				optimization: {
					minimizer: [
						new SwcJsMinimizerRspackPlugin({
							minimizerOptions: {
								mangle: { keep_fnames: true }
							}
						})
					]
				}
			}
		},
		output: {
			assetPrefix: "/",
			distPath: { root: "build" },
			sourceMap: true,
			injectStyles: true
		}
	} satisfies RsbuildConfig;
});

export default config;
