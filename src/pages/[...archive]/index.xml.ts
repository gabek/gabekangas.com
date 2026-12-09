import type { APIRoute, GetStaticPaths } from 'astro'
import { archives, routeParam, type Archive } from '../../content'
import { archiveFeed } from '../../feed'

export const getStaticPaths = (() => archives.map((archive) => ({
  params: { archive: routeParam(archive.path) }, props: { archive }
}))) satisfies GetStaticPaths

export const GET: APIRoute<{ archive: Archive }> = ({ props, site }) => archiveFeed(props.archive, site!)
