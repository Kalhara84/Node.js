import type { Request, Response } from 'express';
import { SysenterController } from './p_sysenter.controller';
import { PSysenterallController } from './p_sysenterall.controller';

// Parameter Master tabs reuse the established p_sysmast handlers and validation.
export const PSysmController = {
    list: SysenterController.list,
    create: SysenterController.create,
    update: SysenterController.update,
    remove: SysenterController.remove,
    allOptions: PSysenterallController.options,
    allDisplay: PSysenterallController.display,

    // The bulk editor checks each Add/Amend/Delete using this screen's rights.
    async saveAll(req: Request, res: Response): Promise<void> {
        const access = res.locals.access;
        res.locals.access = { ...access, p_sysenterall: access?.p_sysm };
        try {
            await PSysenterallController.save(req, res);
        }
        finally {
            res.locals.access = access;
        }
    },
    handleError: SysenterController.handleError,
};
